'use client';

import { useRouter } from 'next/navigation';
import { OtpFlow } from '@/components/otp-flow';

/** Thin client wrapper: after OTP verification the SERVER re-checks the allowlist. */
export function AdminLoginFlow() {
  const router = useRouter();

  return (
    <OtpFlow
      mode="admin"
      onVerified={() => {
        router.push('/admin');
        router.refresh();
      }}
    />
  );
}
