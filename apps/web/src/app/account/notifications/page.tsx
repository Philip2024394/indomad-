import type { Metadata } from 'next';
import { Bell } from 'lucide-react';
import { DashboardPlaceholder } from '@/components/account/dashboard-placeholder';

export const metadata: Metadata = {
  title: 'Notifications · IndonesianMade',
  description:
    'In-app notifications and their delivery preferences.',
  robots: { index: false, follow: false },
};

export default function NotificationsPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Account"
      title="Notifications"
      description="Enquiry replies, verification decisions, listing status changes, and HQ broadcast announcements."
      Icon={Bell}
      awaitingDb
    >
      Once connected, this page lists entries from `system_notification`
      scoped to the signed-in user, with per-channel delivery preferences
      (in-app, email, WhatsApp — where enabled for your country).
    </DashboardPlaceholder>
  );
}
