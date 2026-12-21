'use client';

/**
 * Fetch wrapper for admin panels. JSON-only, redirects to the login page on
 * 401 (expired/absent session) and surfaces server error messages.
 * NOTE: this is convenience — real authorisation happens server-side.
 */
export async function adminApi<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = init.body instanceof FormData;

  const res = await fetch(path, {
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init.headers ?? {}),
    },
  });

  if (res.status === 401) {
    window.location.assign('/admin/login');
    throw new Error('Your session has expired. Please sign in again.');
  }

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };

  if (!res.ok) {
    throw new Error(data?.error ?? `Request failed (${res.status}).`);
  }

  return data;
}

export async function uploadImage(
  scope: string,
  file: File,
): Promise<{ path: string; url: string }> {
  const form = new FormData();
  form.set('scope', scope);
  form.set('file', file);
  return adminApi<{ path: string; url: string }>('/api/admin/upload', {
    method: 'POST',
    body: form,
  });
}
