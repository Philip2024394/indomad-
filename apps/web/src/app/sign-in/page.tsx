import type { Metadata } from 'next';
import { TropicalShell } from '@/components/auth/tropical-shell';
import { SignInForm } from './_sign-in-form';

export const metadata: Metadata = {
  title: 'Sign in · IndoniseaMade',
  description:
    'Sign in to your IndoniseaMade account to continue sourcing Indonesian products, factories, and business premises.',
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <TropicalShell
      heroTitle="Welcome Back"
      heroSubtitle="Sign in to continue your journey with Indonesian craftsmanship"
    >
      <SignInForm />
    </TropicalShell>
  );
}
