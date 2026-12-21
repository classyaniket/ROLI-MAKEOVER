'use client';

import { useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';

export function SignOutButton({ className = 'btn-secondary' }: { className?: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const supabase = getBrowserClient();
        await supabase?.auth.signOut();
        router.push('/');
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
