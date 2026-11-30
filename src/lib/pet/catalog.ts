export type Mood = "sleeping" | "missed_you" | "sleepy" | "hungry" | "messy" | "bored" | "happy" | "calm";
export type Stats = { hunger: number; energy: number; joy: number; clean: number };
export type RoomId = "living" | "bedroom" | "garden" | "kitchen" | "attic";
export type Cue = { kind: string; at: number; by?: string | null };

export const MOOD_TEXT: Record<Mood, string> = {
  sleeping: "schläft tief und fest",
  missed_you: "hat euch vermisst und freut sich riesig",
  sleepy: "ist ein bisschen müde",
  hungry: "hätte gern einen Snack",
  messy: "würde gern gebadet werden",
  bored: "möchte spielen",
  happy: "ist rundum glücklich",
  calm: "ist ganz entspannt",
};

export const STAT_LABEL: Record<keyof Stats, string> = { hunger: "Satt", energy: "Energie", joy: "Freude", clean: "Sauber" };

export const STAGES = [
  { name: "Reiskorn", xp: 0, hint: "ganz klein, mit einem winzigen Keimling" },
  { name: "Knospe", xp: 200, hint: "größer, mit zwei Blättchen" },
  { name: "Blüte", xp: 600, hint: "mit einer kleinen Blütenknospe" },
  { name: "Mondblüte", xp: 1500, hint: "voll erblüht" },
] as const;

export const ROOMS: { id: RoomId; name: string; short: string }[] = [
  { id: "living", name: "Wohnzimmer", short: "Wohnen" },
  { id: "bedroom", name: "Schlafzimmer", short: "Schlafen" },
  { id: "garden", name: "Garten", short: "Garten" },
  { id: "kitchen", name: "Küche", short: "Küche" },
  { id: "attic", name: "Sternwarte", short: "Sterne" },
];

export const QUEST_TEXT: Record<string, string> = {
  feed: "Füttere Mochi",
  pet: "Streichle Mochi",
  play: "Spiel mit Mochi",
  minigame: "Spiel eine Runde Snack-Fangen",
  clean: "Bade Mochi",
};

export const ACHIEVEMENTS: { key: string; name: string; hint: string }[] = [
  { key: "first_feed", name: "Erster Snack", hint: "Mochi zum ersten Mal gefüttert" },
  { key: "first_buy", name: "Shopping", hint: "Etwas im Shop gekauft" },
  { key: "furniture_5", name: "Gemütlich", hint: "5 Möbelstücke aufgestellt" },
  { key: "minigame_50", name: "Schnelle Pfoten", hint: "50 Punkte bei Snack-Fangen" },
  { key: "quests_10", name: "Fleißig", hint: "10 Tagesaufgaben eingelöst" },
  { key: "reunion", name: "Wiedersehen", hint: "Nach langer Zeit wieder da" },
  { key: "bond_5", name: "Vertraut", hint: "Mochis Vertrauen hat Stufe 5 erreicht" },
  { key: "first_trip", name: "Kleine Reise", hint: "Vom ersten Ausflug zurück" },
  { key: "first_harvest", name: "Grüner Daumen", hint: "Zum ersten Mal geerntet" },
  { key: "rare_find", name: "Schatzfund", hint: "Etwas Seltenes gefunden" },
  { key: "stage_1", name: "Knospe", hint: "Mochi ist zum ersten Mal gewachsen" },
  { key: "stage_2", name: "Blüte", hint: "Mochi hat eine Blütenknospe" },
  { key: "stage_3", name: "Mondblüte", hint: "Mochi ist voll erblüht" },
];

export const EVENT_TEXT: Record<string, string> = {
  feed: "hat Mochi gefüttert",
  admin_gift: "hat euch etwas geschenkt (Admin)",
  admin_care: "hat Mochi rundum versorgt (Admin)",
  play: "hat mit Mochi gespielt",
  clean: "hat Mochi gebadet",
  pet: "hat Mochi gestreichelt",
  sleep: "hat Mochi schlafen gelegt",
  wake: "hat Mochi geweckt",
  buy: "hat eingekauft",
  furnish: "hat umgeräumt",
  quest: "hat eine Aufgabe eingelöst",
  minigame: "hat Snack-Fangen gespielt",
  evolve: "war dabei, als Mochi gewachsen ist",
  trip: "hat Mochi auf einen Ausflug geschickt",
  trip_back: "hat Mochi vom Ausflug abgeholt",
  plant: "hat etwas gepflanzt",
  water: "hat den Garten gegossen",
  harvest: "hat geerntet",
  wear: "hat Mochi neu eingekleidet",
  story: "hat ein Kapitel abgeschlossen",
};

export type Personality = "foodie" | "playful" | "cuddly" | "tidy" | "explorer" | "gardener" | "newcomer";
/** Comes from what you actually did most with Mochi in the last 30 days. */
export const PERSONALITY: Record<Personality, { name: string; emoji: string; line: string }> = {
  foodie: { name: "Feinschmecker", emoji: "🍓", line: "denkt am liebsten ans nächste Törtchen" },
  playful: { name: "Wirbelwind", emoji: "🎾", line: "hüpft schon, wenn es einen Ball sieht" },
  cuddly: { name: "Kuschelkissen", emoji: "💗", line: "will vor allem gestreichelt werden" },
  tidy: { name: "Schaumbad-Fan", emoji: "🫧", line: "liebt Seifenblasen über alles" },
  explorer: { name: "Entdecker", emoji: "🧭", line: "träumt vom nächsten Ausflug" },
  gardener: { name: "Gärtnerherz", emoji: "🌱", line: "schaut den Pflanzen beim Wachsen zu" },
  newcomer: { name: "Neuankömmling", emoji: "✨", line: "lernt euch gerade erst kennen" },
};

export type Season = "winter" | "spring" | "summer" | "autumn";
export const SEASON: Record<Season, { name: string; emoji: string; sky: string }> = {
  winter: { name: "Winter", emoji: "❄️", sky: "from-[#cfe6ff] to-[#f4f8ff]" },
  spring: { name: "Frühling", emoji: "🌸", sky: "from-[#ffe1ef] to-[#f3ffe8]" },
  summer: { name: "Sommer", emoji: "☀️", sky: "from-[#bfe9ff] to-[#fff6d6]" },
  autumn: { name: "Herbst", emoji: "🍂", sky: "from-[#ffe2c4] to-[#fff3e6]" },
};
export const SEASON_EVENT: Record<string, string> = {
  advent: "🕯️ Adventszeit: die Wintermütze gibt es jetzt im Shop",
  newyear: "🎆 Frohes neues Jahr!",
  valentine: "💌 Valentinstag",
  halloween: "🎃 Halloween-Wochen: die Kürbismütze gibt es im Shop",
};
export const RARITY: Record<string, { label: string; className: string }> = {
  common: { label: "", className: "" },
  seasonal: { label: "Saison", className: "bg-[#dff3ff] text-[#1d4f7a]" },
  rare: { label: "Selten", className: "bg-[#e9e0ff] text-[#4b2fa6]" },
  legendary: { label: "Legendär", className: "bg-[#fff1b8] text-[#7a5600]" },
};

export const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

/** Room coordinates (-1..1) to world units on the 3D floor. */
export const ROOM_HALF = 1.7;
