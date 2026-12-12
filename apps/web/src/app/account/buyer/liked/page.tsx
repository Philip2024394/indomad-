import type { Metadata } from 'next';
import { Heart } from 'lucide-react';
import { DashboardPlaceholder } from '@/components/account/dashboard-placeholder';

export const metadata: Metadata = {
  title: 'Liked listings · IndonesianMade',
  description:
    'Products, factories and property you have liked. Likes are visible to the seller and to HQ.',
  robots: { index: false, follow: false },
};

export default function LikedListingsPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Buyer dashboard"
      title="Liked listings"
      description="Likes are a soft signal — they let sellers and HQ know a listing resonates with you. They are independent of Save."
      Icon={Heart}
      action={{ href: '/find-products', label: 'Browse products' }}
      awaitingDb
    >
      Once the database is connected, this page shows Products, Factories
      and Property tabs sourced from your `listing_like` rows. A liked
      listing counts toward the seller&apos;s engagement signal but does not
      send an enquiry — use the Enquire button on a listing for that.
    </DashboardPlaceholder>
  );
}
