import type { Metadata } from 'next';
import { Briefcase } from 'lucide-react';
import { DashboardPlaceholder } from '@/components/account/dashboard-placeholder';

export const metadata: Metadata = {
  title: 'Business profile · IndonesianMade',
  description:
    'Your seller category, business details, and declared classification.',
  robots: { index: false, follow: false },
};

export default function SellerBusinessPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Seller dashboard"
      title="Business profile"
      description="Display name, seller category, business legal name, and the classification you declared at registration. Changes to the seller category reset the verification axis for that claim."
      Icon={Briefcase}
      action={{ href: '/register/seller/verification', label: 'Open verification' }}
    >
      Supplier verification and listing authenticity are separate axes
      (sealed doctrine 2026-12-12). A verified seller may still carry
      unverified listings — and a verified listing requires evidence
      beyond identity verification. This page is read-only until the
      Supabase project is provisioned.
    </DashboardPlaceholder>
  );
}
