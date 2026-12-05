import type { Metadata } from "next";

export const metadata: Metadata = { title: { absolute: "Nicht mehr da" }, description: null };

export default function Closed() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6 text-center">
      <p className="max-w-md text-[22px] leading-snug text-foreground">Die Seite gibt&apos;s leider nicht mehr, dir zu verdanken!</p>
    </main>
  );
}
