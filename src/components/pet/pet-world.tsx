"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, Droplets, Lock, Shirt, Sprout } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { PERSONALITY, RARITY, SEASON, SEASON_EVENT, STAGES } from "@/lib/pet/catalog";
import { cn } from "@/lib/utils";
import type { PetData, PetItem, usePet } from "./use-pet";

type Api = ReturnType<typeof usePet>;

const left = (iso: string, now: number) => {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return "fertig";
  const h = Math.floor(ms / 3600e3);
  const m = Math.ceil((ms % 3600e3) / 60e3);
  return h ? `${h} Std. ${m} Min.` : `${m} Min.`;
};

export function hatOf(d: PetData) {
  const id = d.world.cosmetic;
  const it = id ? d.items.find((i) => i.id === id) : null;
  return it ? { model: String(it.effect.model), color: String(it.effect.color) } : null;
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[22px] border-[3px] border-white bg-white/80 p-4 shadow-[0_4px_0_rgba(43,33,64,.08)] backdrop-blur-md dark:border-white/10 dark:bg-white/5">
      <h3 className="text-[16px] font-bold">{title}</h3>
      {subtitle ? <p className="mt-0.5 text-[12.5px] opacity-70">{subtitle}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Pill({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#ff8fb1] to-[#ff6f9c] px-4 text-[14px] font-bold text-white shadow-[inset_0_-3px_0_rgba(0,0,0,.15),0_3px_0_rgba(43,33,64,.12)] transition-transform active:translate-y-0.5 disabled:opacity-50 [&_svg]:size-4",
        className,
      )}
    />
  );
}

/** Trips, garden, story chapters and the wardrobe: Mochi's world beyond the house. */
export function PetWorldPanel({ d, pet, now }: { d: PetData; pet: Api; now: number }) {
  const { me, nameOf } = useApp();
  const reduce = useReducedMotion();
  const w = d.world;
  const p = d.state.pet;
  const qty = (id: string) => d.inventory.find((r) => r.item_id === id)?.qty ?? 0;
  const itemName = (id: string | null | undefined) => d.items.find((i) => i.id === id);
  const personality = PERSONALITY[w.personality] ?? PERSONALITY.newcomer;
  const season = SEASON[w.season.season];
  const trip = w.trip;
  const tripWorld = trip ? w.worlds.find((x) => x.id === trip.world) : null;
  const tripDone = trip ? new Date(trip.returns_at).getTime() <= now : false;
  const seeds = d.items.filter((i) => i.kind === "seed" && qty(i.id) > 0);
  const gardenOpen = d.house.find((h) => h.room === "garden")?.unlocked ?? false;
  const nextChapter = w.story.find((c) => c.chapter === w.story_claimed + 1);
  const wardrobe = d.items.filter((i) => i.kind === "cosmetic" && qty(i.id) > 0);
  const yieldEmoji = (seed: PetItem | null | undefined) => {
    const y = seed?.effect.yield as unknown as { item?: string } | undefined;
    return (y?.item ? itemName(y.item)?.emoji : null) ?? seed?.emoji ?? "🌼";
  };
  const [pickPlot, setPickPlot] = React.useState<number | null>(null);
  const [lastLoot, setLastLoot] = React.useState<string | null>(null);

  return (
    <div className="grid gap-3">
      <div className={cn("flex items-center gap-3 rounded-[22px] border-[3px] border-white bg-gradient-to-r p-3.5 shadow-[0_4px_0_rgba(43,33,64,.08)] dark:border-white/10 dark:from-white/10 dark:to-white/5", season.sky)}>
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/80 text-2xl dark:bg-white/10" aria-hidden>{personality.emoji}</span>
        <div className="min-w-0 flex-1 text-[#2b2140] dark:text-white">
          <p className="text-[15px] font-bold">{p.name} ist ein {personality.name}</p>
          <p className="text-[12.5px] opacity-75">{p.name} {personality.line}. Das ergibt sich aus dem, was ihr in den letzten 30 Tagen am meisten zusammen gemacht habt.</p>
          <p className="mt-1 text-[12.5px] font-semibold">{season.emoji} {season.name}{w.season.event && SEASON_EVENT[w.season.event] ? ` · ${SEASON_EVENT[w.season.event]}` : ""}</p>
        </div>
      </div>

      <Section title="Ausflüge" subtitle={`${p.name} reist in echter Zeit. Wer zuerst da ist, holt ${p.name} ab, die Beute gehört euch beiden.`}>
        {trip && tripWorld ? (
          <div className="flex items-center gap-3 rounded-2xl bg-[#f4efff] p-3 dark:bg-white/5">
            <motion.span
              className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-3xl dark:bg-white/10"
              animate={reduce || tripDone ? undefined : { y: [0, -4, 0] }}
              transition={{ repeat: Infinity, duration: 1.6 }}
              aria-hidden
            >
              {tripWorld.emoji}
            </motion.span>
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold">{tripDone ? `${p.name} ist zurück vom ${tripWorld.name}!` : `${p.name} ist am ${tripWorld.name}`}</p>
              <p className="text-[12.5px] opacity-70">{tripDone ? "Holt Mochi ab und schaut, was es mitbringt." : `zurück in ${left(trip.returns_at, now)} · losgeschickt von ${trip.started_by === me.id ? "dir" : nameOf(trip.started_by)}`}</p>
            </div>
            {tripDone ? (
              <Pill
                disabled={pet.busy}
                onClick={async () => {
                  const r = (await pet.tripCollect()) as { loot?: { coins: number; food: string; food_qty: number; rare: string | null } } | null;
                  if (r?.loot) {
                    const f = itemName(r.loot.food);
                    const rare = itemName(r.loot.rare);
                    setLastLoot(`${r.loot.coins} Münzen, ${r.loot.food_qty}× ${f?.emoji ?? ""} ${f?.name ?? ""}${rare ? ` und ${rare.emoji} ${rare.name} (${RARITY[String(rare.effect.rarity)]?.label || "selten"})!` : ""}`);
                  }
                }}
              >
                Abholen
              </Pill>
            ) : null}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {w.worlds.map((x) => {
              const locked = x.min_stage > p.stage;
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    disabled={locked || pet.busy || p.sleeping}
                    onClick={() => void pet.tripStart(x.id)}
                    className={cn("flex w-full flex-col items-center gap-0.5 rounded-2xl bg-[#f4efff] p-3 text-center transition-transform hover:-translate-y-0.5 disabled:hover:translate-y-0 dark:bg-white/5", locked && "opacity-55")}
                    aria-label={locked ? `${x.name}, ab Stufe ${STAGES[x.min_stage].name}` : `${x.name}, ${x.hours} Stunden`}
                  >
                    <span className="text-3xl" aria-hidden>{locked ? "🔒" : x.emoji}</span>
                    <span className="text-[13.5px] font-semibold">{x.name}</span>
                    <span className="text-[11.5px] opacity-70">{locked ? `ab „${STAGES[x.min_stage].name}“` : `${x.hours} Std. · ${itemName(x.food)?.emoji ?? ""} ${itemName(x.rare)?.emoji ?? ""}?`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {lastLoot ? <p className="mt-2 rounded-xl bg-[#fff4c9] px-3 py-2 text-[13.5px] font-medium dark:bg-[#3d3315]" role="status">Mitgebracht: {lastLoot}</p> : null}
        {!trip && w.last_trip?.loot ? (
          <p className="mt-2 text-[12px] opacity-60">Letzter Ausflug: {w.worlds.find((x) => x.id === w.last_trip!.world)?.name}, abgeholt von {w.last_trip.collected_by === me.id ? "dir" : nameOf(w.last_trip.collected_by)}.</p>
        ) : null}
      </Section>

      <Section title="Garten" subtitle={gardenOpen ? `Wächst in echter Zeit. Gießt der oder die andere, wächst es ein Viertel schneller. ${w.harvests} ${w.harvests === 1 ? "Ernte" : "Ernten"} bisher, mehr Beete ab 5 und 15.` : "Schaltet zuerst den Garten im Shop frei."}>
        {gardenOpen ? (
          <ul className="grid grid-cols-3 gap-2">
            {Array.from({ length: 6 }, (_, i) => {
              const g = w.garden.find((x) => x.plot === i);
              const locked = i >= w.plots;
              const seed = g ? itemName(g.seed) : null;
              const ready = g ? new Date(g.ready_at).getTime() <= now : false;
              const total = g ? new Date(g.ready_at).getTime() - new Date(g.planted_at).getTime() : 1;
              const progress = g ? Math.min(1, (now - new Date(g.planted_at).getTime()) / Math.max(1, total)) : 0;
              const wateredRecently = g?.watered_at ? now - new Date(g.watered_at).getTime() < 3 * 3600e3 : false;
              return (
                <li key={i} className={cn("flex min-h-32 flex-col items-center justify-between gap-1 rounded-2xl bg-[#e9dccb] p-2 text-center dark:bg-[#3a2f28]", locked && "opacity-45")}>
                  {locked ? (
                    <span className="m-auto text-[12px] font-semibold opacity-70"><Lock className="mx-auto mb-1 size-4" />{i < 4 ? "ab 5 Ernten" : "ab 15 Ernten"}</span>
                  ) : g ? (
                    <>
                      <span className="text-[28px] leading-none" aria-hidden style={{ transform: `scale(${0.6 + progress * 0.5})` }}>{ready ? yieldEmoji(seed) : progress > 0.5 ? "🌿" : "🌱"}</span>
                      <span className="text-[11.5px] font-semibold leading-tight">{seed?.name.replace("-Samen", "")}</span>
                      <span className="text-[11px] opacity-70">{ready ? "reif!" : left(g.ready_at, now)}</span>
                      {ready ? (
                        <button type="button" disabled={pet.busy} onClick={() => void pet.garden("harvest", i)} className="h-8 w-full rounded-full bg-[#2ec4b6] text-[12.5px] font-bold text-white disabled:opacity-50">Ernten</button>
                      ) : (
                        <button type="button" disabled={pet.busy || wateredRecently} onClick={() => void pet.garden("water", i)} className="flex h-8 w-full items-center justify-center gap-1 rounded-full bg-[#4aa8ff] text-[12.5px] font-bold text-white disabled:opacity-50" aria-label={`Beet ${i + 1} gießen`}>
                          <Droplets className="size-3.5" /> {wateredRecently ? "gegossen" : "Gießen"}
                        </button>
                      )}
                    </>
                  ) : pickPlot === i ? (
                    <div className="grid w-full gap-1">
                      {seeds.length ? (
                        seeds.map((s) => (
                          <button key={s.id} type="button" disabled={pet.busy} onClick={() => (setPickPlot(null), void pet.garden("plant", i, s.id))} className="rounded-lg bg-white/80 px-1 py-1 text-[11.5px] font-semibold dark:bg-white/10">
                            {s.emoji} {s.name.replace("-Samen", "")} ×{qty(s.id)}
                          </button>
                        ))
                      ) : (
                        <span className="text-[11.5px] opacity-70">Keine Samen. Im Shop unter „Samen“.</span>
                      )}
                      <button type="button" className="text-[11px] underline opacity-70" onClick={() => setPickPlot(null)}>zurück</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setPickPlot(i)} className="m-auto flex flex-col items-center gap-1 text-[12.5px] font-semibold opacity-80" aria-label={`Beet ${i + 1} bepflanzen`}>
                      <Sprout className="size-6" /> Pflanzen
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
      </Section>

      <Section title="Geschichte" subtitle={`${w.story_claimed} von ${w.story.length} Kapiteln. Jedes Kapitel schaltet das nächste frei.`}>
        <ol className="grid gap-2">
          {w.story.map((c) => {
            const done = c.chapter <= w.story_claimed;
            const current = c.chapter === w.story_claimed + 1;
            const reached = c.progress >= c.goal;
            const reward = c.item ? itemName(c.item) : null;
            return (
              <li key={c.chapter} className={cn("flex items-center gap-3 rounded-2xl p-3", done ? "bg-[#e6f6ea] dark:bg-[#1f3a2a]" : current ? "bg-[#fff4c9] dark:bg-[#3d3315]" : "bg-[#f1eef6] opacity-60 dark:bg-white/5")}>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-[14px] font-bold dark:bg-white/10">{done ? <Check className="size-4 text-[#2e9e5b]" /> : c.chapter}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">{current || done ? c.title : "???"}</p>
                  <p className="text-[12px] opacity-70">
                    {current || done ? c.text : "Noch verborgen."}
                    {current ? ` (${Math.min(c.progress, c.goal)}/${c.goal})` : ""}
                    {current || done ? ` · ${c.reward} Münzen${reward ? ` + ${reward.emoji} ${reward.name}` : ""}` : ""}
                  </p>
                </div>
                {current ? (
                  <Pill disabled={!reached || pet.busy} onClick={() => void pet.storyClaim()} className="h-9 px-3 text-[13px]">
                    {reached ? "Abschließen" : "läuft"}
                  </Pill>
                ) : null}
              </li>
            );
          })}
        </ol>
        {!nextChapter && w.story_claimed >= w.story.length ? <p className="mt-2 text-[13px] font-semibold">Die ganze Geschichte ist erzählt. ✨</p> : null}
      </Section>

      <Section title="Garderobe" subtitle="Seltene Stücke findet Mochi nur auf Ausflügen, im Garten oder in der Geschichte. Saison-Stücke gibt es nur in ihrer Jahreszeit.">
        {wardrobe.length ? (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            <li>
              <button type="button" aria-pressed={!w.cosmetic} onClick={() => void pet.wear(null)} disabled={pet.busy} className={cn("flex w-full flex-col items-center gap-1 rounded-2xl p-2.5 text-[12px] font-semibold", !w.cosmetic ? "bg-[#ff7aa2] text-white" : "bg-[#f4efff] dark:bg-white/5")}>
                <span className="text-2xl">🌱</span> ohne
              </button>
            </li>
            {wardrobe.map((it: PetItem) => {
              const r = RARITY[String(it.effect.rarity)] ?? RARITY.common;
              const on = w.cosmetic === it.id;
              return (
                <li key={it.id}>
                  <button type="button" aria-pressed={on} onClick={() => void pet.wear(on ? null : it.id)} disabled={pet.busy} className={cn("flex w-full flex-col items-center gap-1 rounded-2xl p-2.5 text-[12px] font-semibold", on ? "bg-[#ff7aa2] text-white" : "bg-[#f4efff] dark:bg-white/5")}>
                    <span className="text-2xl" aria-hidden>{it.emoji}</span>
                    <span className="w-full truncate">{it.name}</span>
                    {r.label ? <span className={cn("rounded-full px-1.5 text-[10.5px]", r.className)}>{r.label}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-[13.5px] opacity-70"><Shirt className="size-4" /> Noch nichts im Schrank. Schaut im Shop unter „Garderobe“.</p>
        )}
      </Section>
    </div>
  );
}
