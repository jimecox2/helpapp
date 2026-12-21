// app/api/notifications/on-publish/route.js
import { NextResponse } from 'next/server';
import { getMyOrders, getNotificationsByOrder, fetchProjectDataFromPubset, fetchPubsetProjects, updateNotification } from '@/crud/coreCrud';
import { evaluateInProgressProjects } from '@/lib/notifications/notificationEvaluator';
import { deliverAlert } from '@/lib/notifications/deliver';
import { API_URL, FRONTEND_URL } from '@/config/site';
import { userHasAddon, addonMissingText } from '@/lib/license/addons';

// CORS is configured centrally in next.config.mjs for this route.

// ─── In-memory daily dedup cache (Layer 1) ───────────────────────────────────
// Survives normal runtime. Cleared on server restart — Layer 2 (Strapi) covers that.
// Key: `${email}:${YYYY-MM-DD}`, Value: { count: number, sentAt: ISOString }
const publishCache = new Map();

function getTodayStr() {
  return new Date().toISOString().split('T')[0]; // "2026-04-24"
}

// Key is the user, plus the pubset when the app sends one (Auto Alert), so each pubset can alert once a day.
function getCacheKey(email) {
  return `${email}:${getTodayStr()}`;
}

function checkCache(email) {
  return publishCache.get(getCacheKey(email)) || null;
}

function recordCacheSent(email) {
  const key = getCacheKey(email);
  const existing = publishCache.get(key) || { count: 0 };
  publishCache.set(key, {
    count: existing.count + 1,
    sentAt: new Date().toISOString(),
  });
}

// ─── Validate Strapi JWT ──────────────────────────────────────────────────────
async function validateStrapiJwt(jwt) {
  try {
    const res = await fetch(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${jwt}` },
    });
    if (!res.ok) return null;
    const user = await res.json();
    return user?.email ? user : null;
  } catch {
    return null;
  }
}

// ─── POST handler ─────────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    // 1. Extract JWT from Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const jwt = authHeader.split(' ')[1];

    // 2. Validate JWT via Strapi — derives email from the token, no env key needed
    const strapiUser = await validateStrapiJwt(jwt);
    if (!strapiUser) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }
    // Notifications and Alerts add-on (Jim, 21 Dec 2026): every text message costs money.
    if (!(await userHasAddon(strapiUser.email, jwt, 'alerts'))) {
      return NextResponse.json({ skipped: true, addonMissing: 'alerts', message: addonMissingText('alerts') }, { status: 403 });
    }
    // Body { pubsetId } from the app's Publish (Auto Alert ticked): check that pubset. No body: the user's active pubset.
    let pubsetId = null;
    try {
      const body = await request.json();
      const n = Number(body?.pubsetId);
      if (Number.isInteger(n) && n > 0) pubsetId = n;
    } catch { /* no body */ }
    const email = pubsetId ? `${strapiUser.email}:pubset${pubsetId}` : strapiUser.email; // dedup key
    console.log(`📬 on-publish triggered by ${strapiUser.email}${pubsetId ? ` for pubset ${pubsetId}` : ''}`);

    let pubset = null;
    if (pubsetId) {
      try {
        pubset = await fetchPubsetProjects(pubsetId, jwt);
      } catch (err) {
        return NextResponse.json({ error: 'That pubset was not found, or you cannot read it.', details: err.message }, { status: 404 });
      }
      if (!pubset.autoAlert) {
        return NextResponse.json({ status: 'skipped', reason: 'auto_alert_off', message: 'Auto Alert is off for this pubset' });
      }
    }

    // 3. In-memory dedup check (Layer 1 — fast)
    const cached = checkCache(email);
    if (cached) {
      console.log(`⏸️ on-publish skipped for ${email}: already notified today at ${cached.sentAt}`);
      return NextResponse.json({
        status: 'skipped',
        reason: 'duplicate',
        message: 'Already alerted today for this pubset, so nothing was sent again',
        sentAt: cached.sentAt,
      });
    }

    // 4. Fetch orders and active notification configs for this user
    let activeConfigs = [];
    try {
      const orderList = await getMyOrders(strapiUser.email, jwt);
      for (const order of orderList) {
        const notifications = await getNotificationsByOrder(order.id, jwt);
        activeConfigs.push(...notifications.filter(n => n.is_active));
      }
    } catch (err) {
      console.error('❌ on-publish: failed to fetch notification configs:', err);
      return NextResponse.json({ error: 'Failed to fetch notification configs', details: err.message }, { status: 500 });
    }

    if (activeConfigs.length === 0) {
      return NextResponse.json({ status: 'skipped', reason: 'no_configs', message: 'Nobody is set up in Project Alerts (Timebars Cloud) yet' });
    }

    // 5. Strapi date check (Layer 2 — persistent, survives server restarts)
    // Filter out any configs already notified today from any source (cron or prior publish)
    const todayStr = getTodayStr();
    const filteredConfigs = activeConfigs.filter(config => {
      if (!config.last_notification_sent) return true;
      const lastDate = new Date(config.last_notification_sent).toISOString().split('T')[0];
      if (lastDate === todayStr) {
        console.log(`⏸️ Strapi layer: config for ${config.manager_name} already has last_notification_sent today`);
        return false;
      }
      return true;
    });

    if (filteredConfigs.length === 0) {
      recordCacheSent(email);
      return NextResponse.json({
        status: 'skipped',
        reason: 'duplicate',
        message: 'Everyone set up for alerts was already alerted today, so nothing was sent again',
        sentAt: activeConfigs[0]?.last_notification_sent,
      });
    }

    // 6. Fetch user's published project data using their own JWT
    let pjRows = [];
    try {
      const result = pubset || await fetchProjectDataFromPubset(strapiUser.email, jwt);
      pjRows = result.pjRows || [];
      console.log(`📊 on-publish: ${pjRows.length} in-progress projects found${pubset ? ` in pubset "${pubset.name}"` : ''}`);
    } catch (err) {
      console.error('❌ on-publish: failed to fetch project data:', err);
      return NextResponse.json({ error: 'Failed to fetch project data', details: err.message }, { status: 500 });
    }

    if (pjRows.length === 0) {
      return NextResponse.json({ status: 'skipped', reason: 'no_projects', message: 'No in-progress projects to check' });
    }

    // 7. Run the same evaluation engine used by the automated route and manual UI
    const evaluation = evaluateInProgressProjects(pjRows, filteredConfigs);

    if (!evaluation.shouldNotify) {
      console.log(`✅ on-publish: all projects healthy for ${email}`);
      return NextResponse.json({ status: 'healthy', message: 'Projects look good — no issues found', summary: evaluation.summary });
    }

    console.log(`🚨 on-publish: ${evaluation.flaggedProjects.length} projects flagged for ${email}`);

    // 8. Send notifications immediately — no business hours / quiet hours checks on publish
    const results = [];
    for (const notification of evaluation.notifications) {
      const { notificationConfig, flaggedProjects, managerName, projectCount } = notification;
      try {
        const delivery = await deliverAlert(notificationConfig, flaggedProjects, { url: `${FRONTEND_URL}/admin/notifications`, org: { customerId: strapiUser.customer_id, email: strapiUser.email } });
        if (delivery.sent === 0) {
          results.push({ manager: managerName, status: 'failed', error: 'No channel delivered', delivery: delivery.results });
          continue;
        }

        // Update Strapi record — persistent dedup entry (Layer 2)
        try {
          await updateNotification(
            jwt,
            {
              data: {
                last_notification_sent: new Date().toISOString(),
                notification_count_today: (notificationConfig.notification_count_today || 0) + 1,
              },
            },
            notificationConfig.id
          );
        } catch (updateErr) {
          console.error(`❌ Failed to update Strapi notification record for ${managerName}:`, updateErr);
        }

        results.push({ manager: managerName, status: 'sent', projectCount, delivery: delivery.results });
        console.log(`✅ on-publish notification sent to ${managerName}`);
      } catch (err) {
        console.error(`❌ on-publish: failed to send notification to ${managerName}:`, err);
        results.push({ manager: managerName, status: 'failed', error: err.message });
      }
    }

    // 9. Record in in-memory cache (Layer 1) if at least one notification went out
    if (results.some(r => r.status === 'sent')) {
      recordCacheSent(email);
    }

    const flaggedCount = evaluation.flaggedProjects.length;

    const sentCount = results.filter(r => r.status === 'sent').length;
    const projects = `${flaggedCount} project${flaggedCount !== 1 ? 's' : ''} flagged`;
    return NextResponse.json({
      status: sentCount ? 'sent' : 'failed',
      message: sentCount
        ? `${projects}, alert sent to ${sentCount} ${sentCount === 1 ? 'person' : 'people'}`
        : `${projects}, but no alert could be delivered (check Notification Setup in Timebars Cloud)`,
      flaggedProjects: flaggedCount,
      sentCount,
      results,
      summary: evaluation.summary,
    });
  } catch (error) {
    console.error('❌ on-publish notification system error:', error);
    return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'on-publish notification endpoint',
    description: 'POST with Authorization: Bearer <strapi-jwt> to trigger a notification check immediately after a publish event',
    dedup: 'At most 1 notification per user per day (in-memory cache + Strapi last_notification_sent)',
    noTimeChecks: 'Business hours and quiet hours are bypassed — publish events are always immediate',
  });
}
