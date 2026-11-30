"use client";

import * as React from "react";
import { Heart, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/states";
import { must, useQuery } from "@/hooks/use-query";
import { formatDate } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import { LoveHints } from "@/components/couple/love-page";
import { cn } from "@/lib/utils";

export type ComplimentToday = {
  compliment: { id: string; body: string; author_id: string; is_favorite: boolean; created_at: string } | null;
  left: number;
  mine_waiting: number;
};

/** Today's compliment from the jar your partner filled. */
export function ComplimentCard({ today, onChanged }: { today: ComplimentToday | null; onChanged: () => void }) {
  const { supabase, partner, nameOf } = useApp();
  const [open, setOpen] = React.useState(false);
  const [fav, setFav] = React.useState<boolean | null>(null);
  const c = today?.compliment ?? null;
  const isFav = fav ?? c?.is_favorite ?? false;
  const name = partner?.display_name ?? "deinen Schatz";

  async function toggleFav() {
    if (!c) return;
    setFav(!isFav);
    const { error } = await supabase.from("compliments").update({ is_favorite: !isFav }).eq("id", c.id);
    if (error) {
      setFav(isFav);
      toast.error(errorMessage(error));
    }
  }

  return (
    <div data-reveal className="card-surface relative flex h-full min-h-64 flex-col overflow-hidden bg-[linear-gradient(150deg,var(--card)_35%,var(--primary-soft))] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow">compliment of the day</p>
        {c ? (
          <button
            type="button"
            onClick={() => void toggleFav()}
            aria-pressed={isFav}
            aria-label={isFav ? "Aus Favoriten entfernen" : "Als Favorit merken"}
            className="-mt-1.5 -mr-1.5 grid size-9 place-items-center rounded-full text-primary transition-colors hover:bg-primary-soft"
          >
            <Heart className={cn("size-[18px]", isFav && "fill-current")} />
          </button>
        ) : null}
      </div>
      {today === null ? (
        <Skeleton className="mt-4 h-20" />
      ) : c ? (
        <>
          <blockquote className="font-display mt-3 flex-1 text-[1.9rem] leading-[1.05] text-pretty sm:text-[2.2rem]">“{c.body}”</blockquote>
          <p className="mt-3 text-[13px] text-muted-foreground">
            — {nameOf(c.author_id)}
            {today.left ? ` · noch ${today.left} im Glas` : ""}
          </p>
        </>
      ) : (
        <p className="font-display mt-3 flex-1 text-[1.7rem] leading-tight text-muted-foreground">
          Dein Glas ist gerade leer. {name} kann dir hier Komplimente hineinlegen, jeden Tag kommt eins heraus.
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <p className="text-[12.5px] text-muted-foreground">
          {today?.mine_waiting ? `${today.mine_waiting} von dir warten auf ${name}` : `Leg eins für ${name} ins Glas`}
        </p>
        <Button size="sm" variant="soft" onClick={() => setOpen(true)}>
          <Plus /> Kompliment
        </Button>
      </div>
      <JarDialog open={open} onOpenChange={setOpen} onChanged={onChanged} />
    </div>
  );
}

function JarDialog({ open, onOpenChange, onChanged }: { open: boolean; onOpenChange: (o: boolean) => void; onChanged: () => void }) {
  const { supabase, me, partner, nameOf } = useApp();
  const [text, setText] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const name = partner?.display_name ?? "deinen Schatz";

  const list = useQuery(async () => {
    if (!open) return null;
    const rows = must(await supabase.from("compliments").select("*").order("created_at", { ascending: false }).limit(200));
    return {
      waiting: rows.filter((r) => r.author_id === me.id && !r.shown_on),
      mineRead: rows.filter((r) => r.author_id === me.id && r.shown_on),
      forMe: rows.filter((r) => r.recipient_id === me.id).sort((a, b) => (b.shown_on ?? "").localeCompare(a.shown_on ?? "")),
    };
  }, [supabase, me.id, open]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !partner) return;
    setSaving(true);
    const { error } = await supabase.from("compliments").insert({ recipient_id: partner.id, body });
    setSaving(false);
    if (error) return toast.error(errorMessage(error));
    setText("");
    toast.success(`Im Glas für ${name} ♡`);
    void list.refetch();
    onChanged();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("compliments").delete().eq("id", id);
    if (error) return toast.error(errorMessage(error));
    void list.refetch();
    onChanged();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Das Kompliment-Glas</DialogTitle>
          <DialogDescription>Jeden Tag kommt eins heraus, das älteste zuerst. Vorher sieht {name} nichts davon.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <form onSubmit={add} className="grid gap-2">
            <label htmlFor="compliment" className="sr-only">Kompliment für {name}</label>
            <LoveHints categories={["compliments", "happy"]} title={`Das hört ${name} gern`} />
            <Textarea id="compliment" maxLength={280} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Was du an ${name} liebst…`} />
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-muted-foreground tabular-nums">{text.length}/280</span>
              <Button type="submit" size="sm" disabled={saving || !text.trim()}>
                Ins Glas legen
              </Button>
            </div>
          </form>
          {list.error ? (
            <ErrorState message={list.error} onRetry={list.refetch} className="mt-4" />
          ) : !list.data ? (
            <Skeleton className="mt-5 h-32 rounded-2xl" />
          ) : (
            <Tabs defaultValue="waiting" className="mt-5">
              <TabsList>
                <TabsTrigger value="waiting">Wartet ({list.data.waiting.length})</TabsTrigger>
                <TabsTrigger value="read">Gelesen ({list.data.mineRead.length})</TabsTrigger>
                <TabsTrigger value="forMe">Für dich ({list.data.forMe.length})</TabsTrigger>
              </TabsList>
              <TabsContent value="waiting">
                <List
                  rows={list.data.waiting}
                  empty={`Gerade wartet nichts auf ${name}.`}
                  meta={(r) => `geschrieben ${formatDate(r.created_at, { day: "numeric", month: "short" })}`}
                  action={(r) => (
                    <Button size="icon" variant="ghost" aria-label="Zurücknehmen" onClick={() => void remove(r.id)}>
                      <Trash2 />
                    </Button>
                  )}
                />
              </TabsContent>
              <TabsContent value="read">
                <List rows={list.data.mineRead} empty={`${name} hat noch keins gelesen.`} meta={(r) => `gelesen am ${formatDate(r.shown_on!, { day: "numeric", month: "short" })}${r.is_favorite ? " · Favorit ♡" : ""}`} />
              </TabsContent>
              <TabsContent value="forMe">
                <List rows={list.data.forMe} empty="Hier sammeln sich die Komplimente, die du schon bekommen hast." meta={(r) => `${nameOf(r.author_id)} · ${formatDate(r.shown_on!, { day: "numeric", month: "short", year: "numeric" })}${r.is_favorite ? " · ♡" : ""}`} />
              </TabsContent>
            </Tabs>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

type Row = { id: string; body: string; created_at: string; shown_on: string | null; is_favorite: boolean; author_id: string };

function List({ rows, empty, meta, action }: { rows: Row[]; empty: string; meta: (r: Row) => string; action?: (r: Row) => React.ReactNode }) {
  if (!rows.length) return <p className="py-6 text-center text-[14px] text-muted-foreground">{empty}</p>;
  return (
    <ul className="mt-2 divide-y divide-border">
      {rows.map((r) => (
        <li key={r.id} className="flex items-start gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] text-pretty">{r.body}</p>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">{meta(r)}</p>
          </div>
          {action?.(r)}
        </li>
      ))}
    </ul>
  );
}
