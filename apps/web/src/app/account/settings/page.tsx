import type { Metadata } from 'next';
import { Settings } from 'lucide-react';
import { DashboardPlaceholder } from '@/components/account/dashboard-placeholder';

export const metadata: Metadata = {
  title: 'Account settings · IndonesianMade',
  description:
    'Password, language, communication preferences, and account deletion.',
  robots: { index: false, follow: false },
};

export default function SettingsPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Account"
      title="Settings"
      description="Password, language and region, communication preferences, and the irreversible account deletion workflow."
      Icon={Settings}
    >
      This page is intentionally minimal until Supabase Auth is wired.
      Language is already switchable from the flag picker in the header.
      Password change, 2FA enrolment, and the UU 27/2022 PDP account
      deletion workflow live here once real identity is available.
    </DashboardPlaceholder>
  );
}
