// lib/notifications/schedule.js — when the automatic run may send to a person: weekends, business hours,
// quiet hours in their own timezone. Moved out of the old pushover.js (Dec 2026).


/**
 * CLARIFIED QUIET HOURS LOGIC
 * 
 * This function determines if a notification should be sent based on user preferences.
 * The logic hierarchy is:
 * 
 * 1. is_active = false → Never send
 * 2. weekend_notifications = false + (Sat/Sun) → Don't send on weekends
 * 3. business_hours_only = true → Only send 9am-5pm (overrides quiet hours)
 * 4. quiet_hours (8pm-6am default) → Don't send during quiet hours
 * 
 * Examples:
 * - If business_hours_only = true, ignore quiet_hours and only send 9am-5pm
 * - If business_hours_only = false, respect quiet_hours (don't send 8pm-6am)
 * - Weekend notifications are separate from business hours/quiet hours
 */
export const shouldSendNotificationNew = (notificationConfig) => {
  const now = new Date();
  const { 
    is_active, 
    business_hours_only, 
    quiet_hours_start, 
    quiet_hours_end, 
    weekend_notifications,
    timezone 
  } = notificationConfig;

  // Check if notification is active
  if (!is_active) {
    return { shouldSend: false, reason: 'Notification is not active' };
  }

  // Convert current time to user's timezone
  const userTime = new Date(now.toLocaleString("en-US", { timeZone: timezone }));
  const currentHour = userTime.getHours();
  const currentMinute = userTime.getMinutes();
  const currentTimeInMinutes = currentHour * 60 + currentMinute;
  const dayOfWeek = userTime.getDay(); // 0 = Sunday, 6 = Saturday
  
  console.log(`🕐 Time check for ${notificationConfig.manager_name}:`);
  console.log(`   User timezone: ${timezone}`);
  console.log(`   User local time: ${userTime.toLocaleString()}`);
  console.log(`   Day of week: ${dayOfWeek} (0=Sun, 1=Mon...6=Sat)`);
  console.log(`   Current time: ${currentHour}:${currentMinute.toString().padStart(2, '0')}`);
  
  // Check weekend notifications FIRST
  if (!weekend_notifications && (dayOfWeek === 0 || dayOfWeek === 6)) {
    console.log(`   ❌ Weekend notifications disabled`);
    return { shouldSend: false, reason: 'Weekend notifications disabled' };
  }
  
  // Check business hours only setting (overrides quiet hours)
  if (business_hours_only) {
    const businessStart = 9 * 60; // 9 AM
    const businessEnd = 17 * 60; // 5 PM
    
    console.log(`   📋 Business hours only: 9am-5pm`);
    
    if (currentTimeInMinutes < businessStart || currentTimeInMinutes > businessEnd) {
      console.log(`   ❌ Outside business hours (9am-5pm)`);
      return { shouldSend: false, reason: 'Outside business hours (9am-5pm)' };
    }
    
    console.log(`   ✅ Within business hours`);
    return { shouldSend: true };
  }

  // Check quiet hours (only if business_hours_only is false)
  if (quiet_hours_start && quiet_hours_end) {
    const [startHour, startMinute] = quiet_hours_start.split(':').map(Number);
    const [endHour, endMinute] = quiet_hours_end.split(':').map(Number);
    
    const quietStart = startHour * 60 + startMinute;
    const quietEnd = endHour * 60 + endMinute;
    
    console.log(`   🤫 Quiet hours: ${quiet_hours_start}-${quiet_hours_end}`);
    
    // Handle quiet hours that span midnight (e.g., 20:00-06:00)
    if (quietStart > quietEnd) {
      // Quiet hours span midnight (e.g., 8pm to 6am)
      if (currentTimeInMinutes >= quietStart || currentTimeInMinutes <= quietEnd) {
        console.log(`   ❌ Within quiet hours (spans midnight)`);
        return { shouldSend: false, reason: `Within quiet hours (${quiet_hours_start}-${quiet_hours_end})` };
      }
    } else {
      // Quiet hours within same day (e.g., 12:00-14:00)
      if (currentTimeInMinutes >= quietStart && currentTimeInMinutes <= quietEnd) {
        console.log(`   ❌ Within quiet hours (same day)`);
        return { shouldSend: false, reason: `Within quiet hours (${quiet_hours_start}-${quiet_hours_end})` };
      }
    }
    
    console.log(`   ✅ Outside quiet hours`);
  }

  console.log(`   ✅ All checks passed - OK to send`);
  return { shouldSend: true };
};
