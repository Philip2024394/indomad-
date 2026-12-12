import type { Metadata } from 'next';
import { Package } from 'lucide-react';
import { DashboardPlaceholder } from '@/components/account/dashboard-placeholder';

export const metadata: Metadata = {
  title: 'My listings · IndonesianMade',
  description:
    'Product, factory and property listings you have created on IndonesianMade.',
  robots: { index: false, follow: false },
};

export default function SellerListingsPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Seller dashboard"
      title="My listings"
      description="Your draft, pending-review, published and suspended listings — grouped by kind and by lifecycle status."
      Icon={Package}
      action={{ href: '/register/seller/verification', label: 'Check verification status' }}
      awaitingDb
    >
      Once connected, this page lists entries from `listing` scoped to
      your `seller_user_id`, plus the kind-specific extras
      (`product_listing` · `factory_listing` · `property_listing`) and
      their `listing_media` rows. Listings only move from DRAFT to
      PENDING_REVIEW once your identity verification is approved.
    </DashboardPlaceholder>
  );
}
