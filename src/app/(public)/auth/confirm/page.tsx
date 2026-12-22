import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { ConfirmEmail } from '@/components/auth/confirm-email';

export const metadata: Metadata = {
  title: 'Confirm email',
  robots: { index: false, follow: false },
};

export default function ConfirmEmailPage() {
  return (
    <AuthShell title="Email confirmation">
      <ConfirmEmail />
    </AuthShell>
  );
}
