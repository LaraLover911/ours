import type { Metadata } from "next";
import { LovePage } from "@/components/couple/love-page";

export const metadata: Metadata = { title: "Love Language" };

export default function Page() {
  return <LovePage />;
}
