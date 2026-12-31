import { z } from 'zod';

const keys = z.array(z.string());
const snapshotSchema = z.object({
  opened: keys,
  route: keys,
  genusFocus: z.string().nullable(),
  selected: keys,
  full: keys,
  revealed: keys,
  camera: z.object({ x: z.number(), y: z.number(), z: z.number().positive() }).optional(),
});
export type Snapshot = z.infer<typeof snapshotSchema>;
export type Selection = Omit<Snapshot, 'camera'>;

const entries = new Map<string, Snapshot>();
const prefix = 'evolution:';

function read(id: string) {
  try {
    const raw = sessionStorage.getItem(prefix + id);
    if (raw) return snapshotSchema.safeParse(JSON.parse(raw)).data;
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return undefined;
}

function persist(id: string, snapshot: Snapshot) {
  try {
    const key = prefix + id;
    sessionStorage.setItem(key, JSON.stringify(snapshot));
    const previous = Object.keys(sessionStorage).filter((k) => k.startsWith(prefix) && k !== key);
    for (const stale of previous.slice(0, Math.max(0, previous.length - 39)))
      sessionStorage.removeItem(stale);
  } catch {
    // Same-document history still works through entries.
  }
}

export function openExploration(initial: Snapshot) {
  // A locale link loads a new document. Carry only the source entry ID in
  // a transient fragment, then give the translated page its own history entry.
  const source = /^#evolution-([a-f0-9-]{36})$/.exec(location.hash)?.[1];
  const id =
    !source && typeof history.state?.evolutionId === 'string'
      ? String(history.state.evolutionId)
      : crypto.randomUUID();
  const saved = entries.get(id) ?? read(source ?? id);
  const snapshot = saved ?? initial;
  history.replaceState(
    { ...history.state, evolutionId: id },
    '',
    source ? location.pathname + location.search : location.href
  );
  entries.set(id, snapshot);
  if (entries.size > 40) entries.delete(entries.keys().next().value ?? '');

  function save() {
    persist(id, snapshot);
  }
  function translate(event: MouseEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    const link = event.target instanceof Element ? event.target.closest('a[hreflang]') : null;
    if (
      !(link instanceof HTMLAnchorElement) ||
      link.origin !== location.origin ||
      link.pathname !== '/' + link.hreflang + '/evolution'
    )
      return;
    save();
    link.hash = 'evolution-' + id;
  }
  document.addEventListener('click', translate, true);
  window.addEventListener('pagehide', save);
  function close() {
    save();
    document.removeEventListener('click', translate, true);
    window.removeEventListener('pagehide', save);
  }
  return { saved, close };
}
