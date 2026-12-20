// Open-redirect guard: only same-origin absolute paths survive (Review Focus 3).
export function safeCallbackUrl(raw: string | null | undefined): string {
  if (!raw) return "/";
  let path: string;
  try {
    path = decodeURIComponent(raw);
  } catch {
    return "/";
  }
  // Browsers strip tabs/newlines and read "\" as "/": "/\t/x" or "/\x" would become "//x".
  // oxlint-disable-next-line no-control-regex -- matching control chars is the point
  if (!path.startsWith("/") || /[\\\u0000-\u001f]/.test(path) || path.startsWith("//")) return "/";
  return path;
}
