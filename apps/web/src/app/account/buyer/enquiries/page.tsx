import type { Metadata } from 'next';
import { MessageSquare } from 'lucide-react';
import { DashboardPlaceholder } from '@/components/account/dashboard-placeholder';

export const metadata: Metadata = {
  title: 'My enquiries · IndonesianMade',
  description:
    'Enquiries you have sent to sellers and to IndonesianMade HQ.',
  robots: { index: false, follow: false },
};

export default function BuyerEnquiriesPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Buyer dashboard"
      title="My enquiries"
      description="Conversations you have opened with sellers from a listing, plus any free-research or paid-research enquiries lodged with HQ."
      Icon={MessageSquare}
      action={{ href: '/find-products', label: 'Start a new enquiry' }}
      awaitingDb
    >
      Once connected, this page lists entries from `buyer_listing_enquiry`
      (listing-originated conversations) and, where applicable, the
      HQ-pipeline `buyer_enquiry` records escalated from them. Unread
      message counts come from `enquiry_read_state`.
    </DashboardPlaceholder>
  );
}
