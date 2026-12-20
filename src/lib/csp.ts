type CspOptions = { dev: boolean; apiOrigin: string; https: boolean };

// Spec §8.4. style-src keeps 'unsafe-inline' for sonner/Radix inline styles (ADR 0012).
export function buildCsp(nonce: string, { dev, apiOrigin, https }: CspOptions): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `connect-src 'self' ${apiOrigin}`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    // On http://localhost this would upgrade calls to the mock API and break them.
    ...(https ? ["upgrade-insecure-requests"] : []),
  ];
  return directives.join("; ");
}
