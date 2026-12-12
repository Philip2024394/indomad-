import type { Metadata } from 'next';
import { MessageSquare } from 'lucide-react';
import { DashboardPlaceholder } from '@/components/account/dashboard-placeholder';

export const metadata: Metadata = {
  title: 'Enquiries received · IndonesianMade',
  description:
    'Buyer enquiries on listings you own.',
  robots: { index: false, follow: false },
};

export default function SellerEnquiriesPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Seller dashboard"
      title="Enquiries received"
      description="Conversations started by buyers on your listings. Respond here, or close the thread if you cannot help."
      Icon={MessageSquare}
      action={{ href: '/account/seller/listings', label: 'Open My listings' }}
      awaitingDb
    >
      Once connected, this page lists `buyer_listing_enquiry` rows whose
      parent listing has `seller_user_id = you`, and shows the thread of
      `enquiry_message` entries for each. Thread status auto-updates on
      every new message per the `bump_enquiry_on_message` trigger.
    </DashboardPlaceholder>
  );
}
