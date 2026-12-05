/**
 * Closed mode: every page shows only the "gone" screen. Nothing is deleted;
 * all data stays in Supabase. To reopen the app, set CLOSED to false
 * (or set OURS_CLOSED=0 on Vercel) and redeploy.
 */
export const CLOSED: boolean = process.env.OURS_CLOSED !== "0";
