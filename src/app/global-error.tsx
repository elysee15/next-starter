"use client";

import type { ErrorInfo } from "next/error";

// Last resort when the root layout itself fails: no i18n or providers, they may be what broke.
export default function GlobalError({ retry }: ErrorInfo) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "2rem", textAlign: "center" }}>
        <h1>Une erreur est survenue / Something went wrong</h1>
        <button type="button" onClick={retry}>
          Réessayer / Retry
        </button>
      </body>
    </html>
  );
}
