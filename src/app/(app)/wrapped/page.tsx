import type { Metadata } from "next";
import { WrappedPage } from "@/components/wrapped/wrapped-page";

export const metadata: Metadata = { title: "Wrapped" };

export default function Page() {
  return <WrappedPage />;
}
