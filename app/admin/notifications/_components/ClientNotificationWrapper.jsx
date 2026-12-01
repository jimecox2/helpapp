// app/admin/notifications/_components/ClientNotificationWrapper.jsx
// "Preview": runs the alert rules on your published projects in the browser and shows what each person
// would be sent. Nothing is sent from here; each person's "Send now" button sends.
'use client'
import NotificationTestButton from './NotificationTestButton';

const ClientNotificationWrapper = ({ pjRows, notificationSettings, orderList, session }) => (
  <NotificationTestButton
    pjRows={pjRows}
    notificationSettings={notificationSettings}
    orderList={orderList}
    session={session}
    onTestComplete={() => {}}
  />
);

export default ClientNotificationWrapper;
