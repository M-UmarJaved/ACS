// ─────────────────────────────────────────────────────────────────────────────
// Data source switch shared by the app context and the database client.
//
// • Live mode (default when a database is configured): data is read from and
//   saved to Neon PostgreSQL.
// • Demo mode: the generated demo dataset is shown and NOTHING is written to the
//   database, so demo data can never overwrite real school records.
//
// Demo mode is active when no database is configured, when the database could not
// be loaded this session, when someone loads the demo dataset, or when
// localStorage 'acs_dw_mode' is set to 'demo'.
// ─────────────────────────────────────────────────────────────────────────────

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};
const HAS_DATABASE = Boolean(
    String(env.VITE_DATABASE_URL || '').startsWith('postgres') || env.VITE_SUPABASE_URL
);

let sessionDemo = false;
const listeners = new Set();

export function setSessionDemo(value) {
    sessionDemo = Boolean(value);
    listeners.forEach((fn) => fn(isDemoMode()));
}

export function onDataModeChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function isDemoMode() {
    if (!HAS_DATABASE || sessionDemo) return true;
    try {
        return localStorage.getItem('acs_dw_mode') === 'demo';
    } catch {
        return false;
    }
}

// Writes are only blocked inside the browser app; Node scripts (migrations,
// backups) always write normally.
export function isWriteBlocked() {
    return typeof window !== 'undefined' && isDemoMode();
}
