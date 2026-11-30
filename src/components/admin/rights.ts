/** The rights admin can switch off for the other person. A missing key means allowed. */
export const RIGHTS: { id: string; label: string; hint: string }[] = [
  { id: "delete_content", label: "Inhalte löschen", hint: "Erinnerungen, Clips, Notizen, Moodboard, Watchlist, Dates, Wünsche, Orte, Ziele, Termine" },
  { id: "delete_messages", label: "Nachrichten löschen", hint: "Eigene Chat-Nachrichten zurückziehen" },
  { id: "studio", label: "Studio-Überraschungen", hint: "Pops und Jumpscares verschicken" },
  { id: "edit_home", label: "Startseite bearbeiten", hint: "Startdatum, Bilder und Spruch auf Home" },
  { id: "pet_shop", label: "Mochi-Shop", hint: "Münzen im Shop ausgeben" },
  { id: "games", label: "Spiele starten", hint: "Neue Spielrunden anlegen" },
  { id: "calendar", label: "Termine eintragen", hint: "Neue Kalendereinträge" },
  { id: "secrets", label: "Secret Codes", hint: "Neue verschlossene Inhalte" },
  { id: "drops", label: "Daily Drops", hint: "Neue Überraschungen mit Timer" },
];

export const rightLabel = (id: string) => RIGHTS.find((r) => r.id === id)?.label ?? id;
