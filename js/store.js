// Progress and settings in localStorage; drawings in IndexedDB.
// Everything stays on this device. Nothing is sent anywhere.

const KEY = 'risovashka.v1';
const DEFAULTS = {
  name: '',
  stars: {},          // lessonId -> best stars (1..3)
  settings: {
    voice: true,
    sound: true,
    help: 'trace',    // 'trace' = dashed line to trace over, 'watch' = watch then repeat
    paper: false,     // draw on paper, the app only shows the steps
  },
};

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    return { ...structuredClone(DEFAULTS), ...s, settings: { ...DEFAULTS.settings, ...(s.settings || {}) } };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep in memory */ }
}

export function reset() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return structuredClone(DEFAULTS);
}

// ---- gallery (IndexedDB) ----
let dbp = null;
function db() {
  dbp ??= new Promise((resolve, reject) => {
    const r = indexedDB.open('risovashka', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('art', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return dbp;
}

async function run(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction('art', mode);
    const req = fn(tx.objectStore('art'));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const addArt = (blob, title) => run('readwrite', (s) => s.add({ blob, title, date: Date.now() }));
export const listArt = async () => ((await run('readonly', (s) => s.getAll())) || []).reverse();
export const deleteArt = (id) => run('readwrite', (s) => s.delete(id));
