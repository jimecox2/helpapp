// =================================================================
// FILE: app/admin/notifications/page.jsx — Project Alerts (every signed-in user)
// Who gets alerted, how, and at which thresholds. The server setup (provider keys, tests) is on
// /admin/notifications/setup, for Administrators only.
// =================================================================

import Link from 'next/link';
import { redirect } from "next/navigation";
import { getMyOrders, getNotificationsByOrder, fetchProjectDataFromPubset } from '@/crud/coreCrud';
import { auth } from "@/auth/auth";
import { addonGate } from '@/components/AddonGate'
import { isAdministrator } from '@/lib/auth/rbac';
import { getChannelStatus } from '@/lib/notifications/channels';
import NotificationsList from './_components/NotificationsList';
import ChannelStatusBar from './_components/ChannelStatusBar';
import ClientNotificationWrapper from './_components/ClientNotificationWrapper';
import ProjectDataDisplay from '../_components/ProjectDataDisplay';
import { WWW_URL } from '@/config/site';

export const metadata = { title: 'Project Alerts' };
export const dynamic = 'force-dynamic';

const STEPS = [
  ['Add a person', 'Who gets the alert, their mobile phone and email, and how they want it: text, email or Pushover.'],
  ['Set thresholds', 'Which project conditions raise an alert (health, budget, commitment and more).'],
  ['Turn on Auto Alert', 'In Timebars, Agilebars or Costbars, tick Auto Alert on a pubset in Publishing and Syncing. Publishing it then checks the projects and sends alerts.'],
];

const NotificationManagementPage = async () => {
  const session = await auth();

  if (!session) {
    redirect("/auth/signin?callbackUrl=/admin/notifications");
  }
  const gate = await addonGate('alerts', session);
  if (gate) return gate;

  const { user: { email }, jwt } = session;
  const isAdmin = isAdministrator(session);
  const channels = getChannelStatus();

  let orderList = [];
  let orderNotifications = {};
  let ordersError = null;
  let pfRows = [];
  let pjRows = [];
  let activeNotificationSettings = [];

  try {
    orderList = await getMyOrders(email, jwt);
    for (const order of orderList) {
      try {
        const notifications = await getNotificationsByOrder(order.id, jwt);
        orderNotifications[order.id] = notifications;
        activeNotificationSettings.push(...notifications.filter(n => n.is_active));
      } catch (err) {
        console.error(`Error fetching notifications for order ${order.id}:`, err);
        orderNotifications[order.id] = [];
      }
    }
  } catch (err) {
    console.error('Error fetching orders:', err);
    ordersError = 'Your licences could not be read. Please try again later.';
  }
  try {
    const result = await fetchProjectDataFromPubset(email, jwt);
    pfRows = result.pfRows;
    pjRows = result.pjRows;
  } catch {
    // No published projects yet: the preview below says so.
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">Project Alerts</h1>
            <p className="text-gray-600 mt-2 max-w-3xl">
              Send a text, email or push alert when an in-progress project crosses the thresholds you choose.
              Signed in as {email}.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/notifications/history" className="inline-flex items-center px-3 py-2 text-sm rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-100">
              Alert history
            </Link>
            {isAdmin && (
              <Link href="/admin/notifications/setup" className="inline-flex items-center px-3 py-2 text-sm rounded-md bg-gray-800 text-white hover:bg-gray-900">
                Notification Setup (IT)
              </Link>
            )}
          </div>
        </div>

        <ChannelStatusBar channels={channels} isAdmin={isAdmin} />

        <ol className="grid gap-3 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="text-sm font-semibold text-gray-900">{i + 1}. {title}</div>
              <p className="mt-1 text-sm text-gray-600">{text}</p>
            </li>
          ))}
        </ol>

        {ordersError ? (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded" role="alert">
            {ordersError}
          </div>
        ) : orderList.length === 0 ? (
          <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded" role="alert">
            <strong className="font-bold">No licence found.</strong>{' '}
            Alerts are set up per licence.{' '}
            <a href={`${WWW_URL}/sales/pricing`} className="underline hover:text-blue-900">See plans and pricing</a>.
          </div>
        ) : (
          <NotificationsList
            orderList={orderList}
            orderNotifications={orderNotifications}
            session={session}
            channels={channels}
            isAdmin={isAdmin}
          />
        )}

        <ClientNotificationWrapper
          pjRows={pjRows}
          notificationSettings={activeNotificationSettings}
          orderList={orderList}
          session={session}
        />

        <ProjectDataDisplay pjRows={pjRows} pfRows={pfRows} orderList={orderList} />
      </div>
    </div>
  );
};

export default NotificationManagementPage;
