/** Only same-site paths are honoured as post-login targets (open-redirect safe). */
export function safeNext(raw: string | string[] | undefined): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  // Browsers read "\" as "/" and drop tabs/newlines, so those could form "//host".
  if (!value || !/^\/(?![/\\])[^\\\u0000-\u001f]*$/.test(value)) return undefined;
  return value;
}
