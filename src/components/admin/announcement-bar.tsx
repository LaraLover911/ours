"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";

const KEY = "ours-ann-hidden";
const readHidden = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
};

/** Admin announcements, as a slim banner at the top of every page until they run out. */
export function AnnouncementBar() {
  const { supabase, nameOf } = useApp();
  const q = useQuery(async () => must(await supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(3)), [supabase]);
  useRealtimeRefetch(["announcements"], () => void q.refetch(), "ann-bar");
  const [hidden, setHidden] = React.useState<string[]>([]);
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads this browser's dismissed list once after mount
    setHidden(readHidden());
  }, []);

  const [now] = React.useState(() => Date.now());
  const active = (q.data ?? []).filter((a) => new Date(a.until).getTime() > now && !hidden.includes(a.id));

  function hide(id: string) {
    const next = [...hidden, id].slice(-20);
    setHidden(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode */
    }
  }

  return (
    <AnimatePresence initial={false}>
      {active.map((a) => (
        <motion.div
          key={a.id}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="overflow-hidden"
        >
          <div role="status" className="mx-auto mt-[calc(var(--safe-top)+0.5rem)] flex max-w-6xl items-center gap-3 px-4 sm:px-6 lg:mt-4 lg:px-10">
            <div className="flex flex-1 items-center gap-3 rounded-2xl border border-primary/30 bg-primary-soft/60 px-4 py-2.5 text-[14px]">
              <span className="text-[18px]">{a.emoji ?? "📣"}</span>
              <span className="min-w-0 flex-1">
                {a.body}
                <span className="ml-2 text-[12px] text-muted-foreground">· {nameOf(a.author_id)}</span>
              </span>
              <button type="button" aria-label="Ansage ausblenden" onClick={() => hide(a.id)} className="grid size-7 place-items-center rounded-full hover:bg-background/60">
                <X className="size-4" />
              </button>
            </div>
          </div>
        </motion.div>
      ))}
    </AnimatePresence>
  );
}
