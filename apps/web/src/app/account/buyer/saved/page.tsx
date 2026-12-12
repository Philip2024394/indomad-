import type { Metadata } from 'next';
import { Bookmark } from 'lucide-react';
import { DashboardPlaceholder } from '@/components/account/dashboard-placeholder';

export const metadata: Metadata = {
  title: 'Saved listings · IndonesianMade',
  description:
    'Products, factories and property you have saved. Backed by the IndonesianMade marketplace database.',
  robots: { index: false, follow: false },
};

export default function SavedListingsPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Buyer dashboard"
      title="Saved listings"
      description="Everything you have saved from the product, factory and property directories, grouped by kind."
      Icon={Bookmark}
      action={{ href: '/find-products', label: 'Browse products' }}
      awaitingDb
    >
      Once the database is connected, this page shows three tabs — Products,
      Factories and Property — each with a landscape card grid pulled from
      your `listing_save` rows. Saving happens from the Save button on every
      listing card; nothing else needs to be done here.
    </DashboardPlaceholder>
  );
}
