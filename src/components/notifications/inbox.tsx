"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Bell, BellRing, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/shared/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/utils/dates";
import type { Row } from "@/types/app";

export type InboxItem = Row<"inbox">;

/** Which inbox area a path belongs to ("/" is home, "/surprises/x" is surprises). */
export function areaOf(pathname: string) {
  const seg = pathname.split("/")[1] ?? "";
  return seg === "" ? "home" : seg;
}

/** The area a nav link counts for. */
export const areaOfHref = (href: string) => (href === "/" ? "home" : href.slice(1));

type InboxValue = {
  counts: Record<string, number>;
  total: number;
  items: InboxItem[];
  loading: boolean;
  markSeen: (area?: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const InboxContext = React.createContext<InboxValue>({ counts: {}, total: 0, items: [], loading: true, markSeen: async () => {}, refresh: async () => {} });
export const useInbox = () => React.useContext(InboxContext);

export function InboxProvider({ children }: { children: React.ReactNode }) {
  const { supabase, me, unreadTotal } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [counts, setCounts] = React.useState<Record<string, number>>({});
  const [items, setItems] = React.useState<InboxItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const areaRef = React.useRef(areaOf(pathname));

  const refresh = React.useCallback(async () => {
    const [c, l] = await Promise.all([
      supabase.rpc("inbox_counts"),
      supabase.from("inbox").select("*").eq("user_id", me.id).order("created_at", { ascending: false }).limit(40),
    ]);
    if (c.data) setCounts(Object.fromEntries(c.data.map((r) => [r.area, Number(r.unseen)])));
    if (l.data) setItems(l.data);
    setLoading(false);
  }, [supabase, me.id]);

  const markSeen = React.useCallback(
    async (area?: string) => {
      // Optimistic: the counter goes away right when you look.
      setCounts((c) => (area ? { ...c, [area]: 0 } : {}));
      setItems((list) => list.map((i) => (!i.seen_at && (!area || i.area === area) ? { ...i, seen_at: new Date().toISOString() } : i)));
      await supabase.rpc("inbox_seen", { p_area: area ?? undefined });
    },
    [supabase],
  );

  // First load.
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server once; setState happens after the fetch
    void refresh();
  }, [refresh]);

  // Looking at an area clears its counter.
  const area = areaOf(pathname);
  React.useEffect(() => {
    areaRef.current = area;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- visiting an area marks it seen on the server too
    if (counts[area]) void markSeen(area);
  }, [area, counts, markSeen]);

  // New things arrive live: counter, list and a small pop-up.
  React.useEffect(() => {
    const channel = supabase
      .channel(`ours:inbox:${me.id}:${Math.random().toString(36).slice(2, 8)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "inbox", filter: `user_id=eq.${me.id}` }, (payload) => {
        const row = payload.new as InboxItem;
        setItems((list) => [row, ...list.filter((i) => i.id !== row.id)].slice(0, 40));
        if (row.area === areaRef.current && document.visibilityState === "visible") {
          void supabase.rpc("inbox_seen", { p_area: row.area });
          return;
        }
        setCounts((c) => ({ ...c, [row.area]: (c[row.area] ?? 0) + 1 }));
        if (document.visibilityState === "visible") {
          try {
            navigator.vibrate?.(row.kind === "reminder" ? [40, 60, 40] : 30);
          } catch {
            /* not supported */
          }
          toast(row.kind === "reminder" ? "Erinnerung" : "Neu für dich", {
            description: row.kind === "reminder" && row.body ? `${row.title} · ${row.body}` : row.title,
            icon: row.kind === "reminder" ? "⏰" : "✨",
            action: { label: "Ansehen", onClick: () => router.push(row.url) },
            duration: 6000,
          });
        }
      })
      .subscribe();
    const onFocus = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onFocus);
      void supabase.removeChannel(channel);
    };
  }, [supabase, me.id, refresh, router]);

  const total = Object.entries(counts).reduce((s, [k, n]) => (k === "chat" ? s : s + n), 0);

  // The number on the app icon (installed app): unread chat + news.
  React.useEffect(() => {
    const n = total + unreadTotal;
    const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    try {
      if (n > 0) void nav.setAppBadge?.(n).catch(() => {});
      else void nav.clearAppBadge?.().catch(() => {});
    } catch {
      /* not supported */
    }
  }, [total, unreadTotal]);

  const value = React.useMemo(() => ({ counts, total, items, loading, markSeen, refresh }), [counts, total, items, loading, markSeen, refresh]);
  return <InboxContext.Provider value={value}>{children}</InboxContext.Provider>;
}

export function CountBadge({ count, className }: { count: number; className?: string }) {
  return (
    <AnimatePresence>
      {count > 0 ? (
        <motion.span
          key="badge"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0 }}
          transition={{ type: "spring", stiffness: 600, damping: 22 }}
          aria-label={`${count} neu`}
          className={cn("grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10.5px] leading-none font-semibold text-primary-foreground", className)}
        >
          {count > 99 ? "99+" : count}
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}

const AREA_LABEL: Record<string, string> = {
  home: "Home", chat: "Chat", memories: "Memories", clips: "Clips", photo: "Photo", voice: "Voice", play: "Play", challenge: "Challenge",
  watchlist: "Watchlist", moodboard: "Moodboard", surprises: "Daily Drop", secrets: "Secret Codes", letters: "Letters", diary: "Diary",
  notes: "Notes", love: "Love Language", questions: "Questions", calendar: "Calendar", dates: "Dates", map: "Our world",
  wishlist: "Wishlist", goals: "Goals", pet: "Mochi", admin: "Admin",
};

/** The bell: everything new for you, newest first. */
export function InboxBell({ className, variant = "plain" }: { className?: string; variant?: "plain" | "floating" }) {
  const { total, items, markSeen } = useInbox();
  const { profiles } = useApp();
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
  const unseen = items.filter((i) => !i.seen_at);
  const seen = items.filter((i) => i.seen_at).slice(0, 20);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={total ? `Neuigkeiten, ${total} neu` : "Neuigkeiten"}
        className={cn(
          "relative grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
          variant === "floating" && "glass border border-border shadow-soft",
          className,
        )}
      >
        {total ? <BellRing className="size-[19px] text-primary" /> : <Bell className="size-[19px]" />}
        <CountBadge count={total} className="absolute -top-0.5 -right-0.5" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent variant="sheet">
          <DialogHeader>
            <DialogTitle>Neuigkeiten</DialogTitle>
            <DialogDescription>Was es Neues für dich gibt, und deine Erinnerungen.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            {unseen.length ? (
              <div className="mb-3 flex justify-end">
                <Button size="sm" variant="ghost" onClick={() => void markSeen()}>
                  <CheckCheck /> Alles gelesen
                </Button>
              </div>
            ) : null}
            {!items.length ? <p className="py-10 text-center text-[14px] text-muted-foreground">Noch nichts Neues. Sobald etwas für dich dazukommt, siehst du es hier.</p> : null}
            <ul className="grid gap-1.5">
              {[...unseen, ...seen].map((i) => (
                <li key={i.id}>
                  <Link
                    href={i.url}
                    onClick={() => {
                      setOpen(false);
                      if (!i.seen_at) void markSeen(i.area);
                      router.prefetch(i.url);
                    }}
                    className={cn("flex items-start gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-muted", !i.seen_at && "bg-primary-soft/40")}
                  >
                    {i.kind === "reminder" || !i.actor_id ? (
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-[17px]">{i.kind === "reminder" ? "⏰" : "✨"}</span>
                    ) : (
                      <Avatar profile={profiles[i.actor_id] ?? null} size="sm" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] leading-snug">{i.title}</span>
                      {i.body ? <span className="block text-[12.5px] text-muted-foreground">{i.body}</span> : null}
                      <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                        {AREA_LABEL[i.area] ?? i.area} · {timeAgo(i.created_at)}
                      </span>
                    </span>
                    {!i.seen_at ? <span aria-label="neu" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" /> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
