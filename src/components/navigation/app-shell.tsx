"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CallProvider } from "@/components/call/call-provider";
import { PopDelivery } from "@/components/pops/pop-delivery";
import { AffectionReceiver } from "@/components/today/affection";
import { PushBootstrap } from "@/components/notifications/push-bootstrap";
import { InboxBell, InboxProvider, areaOfHref, useInbox } from "@/components/notifications/inbox";
import { AnnouncementBar } from "@/components/admin/announcement-bar";
import { LogOut, MoreHorizontal } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/shared/avatar";
import { HeartGlyph, Logo } from "@/components/shared/heart";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SmoothScroll } from "@/components/animations/smooth-scroll";
import { PhotoRefImage } from "@/components/shared/media";
import { cn } from "@/lib/utils";
import { Mochi2D } from "@/components/pet/mochi-2d";
import { MOBILE_PRIMARY, MOCHI_ITEM, NAV_GROUPS, NAV_ITEMS, isActive } from "./nav-items";

function UnreadDot({ count, className }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span
      aria-label={`${count} ungelesen`}
      className={cn("grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10.5px] leading-none font-semibold text-primary-foreground", className)}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** Mochi's own entry: a little game tile, set apart from the rest of the menu. */
function MochiTile({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  const pathname = usePathname();
  const active = isActive(pathname, MOCHI_ITEM.href);
  const { counts } = useInbox();
  return (
    <Link
      href={MOCHI_ITEM.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label="Mochi, euer Spiel"
      className={cn(
        "group flex items-center gap-3 rounded-2xl border-[3px] border-white bg-gradient-to-br from-[#bfe5ff] via-[#ffe1ea] to-[#fff3ea] p-2 pr-3 text-[#2b2140] shadow-[0_4px_0_rgba(43,33,64,.10)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 dark:border-white/10 dark:from-[#1d2742] dark:via-[#2b2140] dark:to-[#241b33] dark:text-white",
        active && "ring-2 ring-[#ff6fa0] ring-offset-2 ring-offset-background",
        className,
      )}
    >
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/80 dark:bg-white/10">
        <Mochi2D mood="happy" stage={1} className="w-[88%] text-[#2b2140] transition-transform group-hover:scale-110" />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[15px] font-semibold">Mochi</span>
        <span className="block truncate text-[12px] opacity-70">euer Spiel</span>
      </span>
      <UnreadDot count={counts.pet ?? 0} />
      <span className="rounded-full bg-[#ff6fa0] px-2.5 py-1 text-[12px] font-bold text-white shadow-[inset_0_-2px_0_rgba(0,0,0,.15)]">{active ? "Im Spiel" : "Spielen"}</span>
    </Link>
  );
}

function useSignOut() {
  const router = useRouter();
  const { supabase } = useApp();
  return async () => {
    await supabase.auth.signOut();
    try {
      localStorage.removeItem("ours-theme");
    } catch {
      /* ignore */
    }
    router.replace("/login");
    router.refresh();
  };
}

function Sidebar() {
  const pathname = usePathname();
  const { me, partner, partnerOnline, unreadTotal } = useApp();
  const { counts } = useInbox();
  const signOut = useSignOut();

  return (
    <aside className="sticky top-0 hidden h-dvh w-[15.5rem] shrink-0 flex-col border-r border-border bg-background/80 px-3 py-5 lg:flex xl:w-[17rem]">
      <div className="flex items-center justify-between px-3">
        <Link href="/" aria-label="ours. Home">
          <Logo />
        </Link>
        <InboxBell className="-mr-1" />
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5">
        <span className="flex -space-x-2.5">
          <Avatar profile={me} size="sm" ring />
          <Avatar profile={partner} size="sm" ring online={partnerOnline} />
        </span>
        <div className="min-w-0 text-[13px] leading-tight">
          <p className="truncate font-medium">
            {me.display_name} <HeartGlyph className="inline size-3 animate-heartbeat text-primary" /> {partner?.display_name ?? "…"}
          </p>
          <p className="truncate text-muted-foreground">{partnerOnline ? `${partner?.display_name} ist online` : "just us"}</p>
        </div>
      </div>

      <nav aria-label="Hauptnavigation" className="no-scrollbar mt-5 flex-1 overflow-y-auto">
        {NAV_GROUPS.map((g) => (
          <div key={g.id} className="mb-3">
            {g.id !== "us" ? <p className="eyebrow mb-1 px-3 text-[10.5px]">{g.label}</p> : null}
            <ul className="grid gap-0.5">
              {NAV_ITEMS.filter((i) => i.group === g.id && (!i.adminOnly || me.role === "abdullah")).map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-9 items-center gap-3 rounded-xl px-3 text-[14px] transition-colors",
                        active ? "text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      {active ? (
                        <motion.span layoutId="sidebar-active" className="absolute inset-0 rounded-xl bg-card shadow-soft ring-1 ring-border" transition={{ type: "spring", stiffness: 500, damping: 40 }} />
                      ) : null}
                      <Icon className={cn("relative size-[18px]", active && "text-primary")} />
                      <span className="relative flex-1">{item.label}</span>
                      <UnreadDot count={item.href === "/chat" ? unreadTotal : (counts[areaOfHref(item.href)] ?? 0)} className="relative" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <MochiTile className="mt-3" />

      <button
        onClick={signOut}
        className="mt-2 flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
      >
        <LogOut className="size-[18px]" /> Abmelden
      </button>
    </aside>
  );
}

function MobileNav({ hidden }: { hidden: boolean }) {
  const pathname = usePathname();
  const { unreadTotal, me, partner } = useApp();
  const { counts } = useInbox();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const signOut = useSignOut();
  const primary = NAV_ITEMS.filter((i) => MOBILE_PRIMARY.includes(i.href));
  const more = NAV_ITEMS.filter((i) => !MOBILE_PRIMARY.includes(i.href) && (!i.adminOnly || me.role === "abdullah"));
  const moreActive = more.some((i) => isActive(pathname, i.href)) || isActive(pathname, MOCHI_ITEM.href);
  const moreCount = more.reduce((s, i) => s + (counts[areaOfHref(i.href)] ?? 0), 0) + (counts.pet ?? 0);


  return (
    <>
      <nav
        aria-label="Hauptnavigation"
        className={cn(
          "glass fixed inset-x-0 bottom-0 z-40 border-t border-border pb-[var(--safe-bottom)] transition-transform duration-300 lg:hidden",
          hidden && "translate-y-full",
        )}
      >
        <ul className="mx-auto grid h-[var(--bottom-nav-h)] max-w-lg grid-cols-5 px-2">
          {primary.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href} className="grid">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("relative flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium", active ? "text-primary" : "text-muted-foreground")}
                >
                  <span className="relative">
                    <Icon className="size-[22px]" strokeWidth={active ? 2.1 : 1.7} />
                    <UnreadDot count={item.href === "/chat" ? unreadTotal : (counts[areaOfHref(item.href)] ?? 0)} className="absolute -top-1.5 -right-2.5" />
                  </span>
                  {item.label}
                  {active ? <motion.span layoutId="tab-dot" className="absolute top-1 size-1 rounded-full bg-primary" /> : null}
                </Link>
              </li>
            );
          })}
          <li className="grid">
            <button
              onClick={() => setMoreOpen(true)}
              className={cn("flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium", moreActive ? "text-primary" : "text-muted-foreground")}
              aria-haspopup="dialog"
            >
              <span className="relative">
                <MoreHorizontal className="size-[22px]" />
                <UnreadDot count={moreCount} className="absolute -top-1.5 -right-2.5" />
              </span>
              Mehr
            </button>
          </li>
        </ul>
      </nav>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent variant="sheet">
          <DialogHeader>
            <InboxBell className="absolute top-3 right-14" />
            <DialogTitle>our little world</DialogTitle>
            <DialogDescription>
              {me.display_name} &amp; {partner?.display_name ?? "…"} ♡
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {NAV_GROUPS.map((g) => {
              const items = more.filter((i) => i.group === g.id);
              if (!items.length) return null;
              return (
                <div key={g.id} className="mb-4">
                  <p className="eyebrow mb-2">{g.label}</p>
                  <ul className="grid grid-cols-4 gap-2">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(pathname, item.href);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setMoreOpen(false)}
                            className={cn(
                              "flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border border-border bg-background px-1 text-center text-[11.5px] leading-tight font-medium transition-transform active:scale-95",
                              active && "border-primary/30 bg-primary-soft text-primary-soft-foreground",
                            )}
                          >
                            <span className="relative">
                              <Icon className="size-[22px]" strokeWidth={1.7} />
                              <UnreadDot count={counts[areaOfHref(item.href)] ?? 0} className="absolute -top-2 -right-3" />
                            </span>
                            <span className="w-full truncate">{item.label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
            <p className="eyebrow mb-2">game</p>
            <MochiTile onNavigate={() => setMoreOpen(false)} />
            <button onClick={signOut} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm text-muted-foreground hover:bg-muted">
              <LogOut className="size-4" /> Abmelden
            </button>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const inConversation = /^\/chat\/[^/]+/.test(pathname);

  const { settings } = useApp();
  const fullBleed = pathname.startsWith("/chat") || pathname.startsWith("/clips");
  return (
    <CallProvider>
    <InboxProvider>
    <div className="flex min-h-dvh">
      {settings.background_image ? (
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 opacity-[0.10] blur-[2px] saturate-[0.8] dark:opacity-[0.07]">
          <PhotoRefImage value={settings.background_image} className="absolute inset-0" sizes="100vw" />
        </div>
      ) : null}
      <SmoothScroll disabled={fullBleed} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2">
        Zum Inhalt springen
      </a>
      <Sidebar />
      <div className="relative min-w-0 flex-1">
          <main
            id="main"
            key={pathname.startsWith("/chat") ? "/chat" : pathname}
            className={cn(
              "animate-page-in min-w-0",
              !fullBleed && "pb-[calc(var(--bottom-nav-h)+var(--safe-bottom)+1.5rem)] lg:pb-12",
            )}
          >
            <AnnouncementBar />
            {children}
          </main>
      </div>
      <MobileNav hidden={inConversation} />
    </div>
    <PopDelivery />
    <AffectionReceiver />
        <PushBootstrap />
    </InboxProvider>
    </CallProvider>
  );
}

export function PageContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-4 pt-[calc(var(--safe-top)+1rem)] sm:px-6 lg:px-10 lg:pt-8", className)}>{children}</div>
  );
}
