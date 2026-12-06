/**
 * Closed mode: every page shows only the "gone" screen. Nothing is deleted;
 * all data stays in Supabase. To reopen the app, set CLOSED to false
 * Off by default. To close again, set OURS_CLOSED=1 on Vercel (or change this line) and redeploy.
 */
export const CLOSED: boolean = process.env.OURS_CLOSED === "1";
