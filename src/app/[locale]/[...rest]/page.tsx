import { notFound } from "next/navigation";

// Unknown paths render the localized not-found inside [locale]/layout: dynamic, so scripts carry the CSP nonce.
export default function CatchAll() {
  notFound();
}
