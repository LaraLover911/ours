import type { Metadata } from "next";
import { SecretsPage } from "@/components/secrets/secrets-page";

export const metadata: Metadata = { title: "Secret Codes" };

export default function Page() {
  return <SecretsPage />;
}
