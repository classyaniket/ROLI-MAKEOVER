'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { postAuth } from '@/lib/auth/client';

export function SignOutButton({ className = 'btn-secondary' }: { className?: string }) {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');

  const logout = async () => {
    setState('busy');
    const result = await postAuth('logout');
    if (!result.ok) {
      setState('failed');
      return;
    }
    router.push('/');
    router.refresh();
  };

  return (
    <button type="button" className={className} disabled={state === 'busy'} onClick={logout}>
      {state === 'busy' ? 'Logging out…' : state === 'failed' ? 'Logout failed — retry' : 'Logout'}
    </button>
  );
}
