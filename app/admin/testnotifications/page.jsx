// The old "Test Pushover / SMS" page: its tests are on Notification Setup now.
import { redirect } from 'next/navigation'

export default function TestNotificationsMoved() {
  redirect('/admin/notifications/setup')
}
