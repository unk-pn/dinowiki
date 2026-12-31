import { type Interval, type PaleoLanguage, periodsSchema } from '@dinowiki/contracts';

import { notes as englishNotes } from '../data/locales/en/periods';
import { events } from '../data/locales/events';
import { names, notes } from '../data/locales/ru/periods';
import type { loadPaleo } from './load';

const epochQualifierPattern = /^(Early|Middle|Late) /;

export function projectPeriods(paleo: Awaited<ReturnType<typeof loadPaleo>>, lang: PaleoLanguage) {
  const units = new Map<string, Interval>();

  function add(unit: Interval) {
    unit.note = englishNotes[unit.id];
    if (lang === 'ru') {
      unit.name = names[unit.id] ?? unit.id;
      unit.note = notes[unit.id] ?? unit.note;
    }
    const old = units.get(unit.id);
    if (old) old.younger = unit.younger;
    else units.set(unit.id, unit);
  }
  for (const [id, s] of Object.entries(paleo.timescale?.stages ?? {}).sort(
    ([, a], [, b]) => b.from_ma - a.from_ma
  )) {
    const epoch = s.period,
      period = epoch.replace(epochQualifierPattern, '');
    if (!['Triassic', 'Jurassic', 'Cretaceous'].includes(period)) continue;
    const ages = { period, older: s.from_ma, younger: s.to_ma };
    add({ ...ages, id: period, parent: null, kind: 'period', name: period });
    add({ ...ages, id: epoch, parent: period, kind: 'epoch', name: epoch });
    add({ ...ages, id, parent: epoch, kind: 'stage', name: id });
  }
  const genera = [];
  for (const name of [...paleo.genusKeys].sort()) {
    const genus = paleo.getEntity('genera', name, lang);
    if (!genus) continue;
    const counts = new Map<string, number>();
    for (const { period } of genus.species) {
      const ids = new Set<string>();
      for (const key of [...(period.name ?? []), ...(period.stage ?? [])]) {
        let u = units.get(key);
        while (u) {
          ids.add(u.id);
          u = u.parent ? units.get(u.parent) : undefined;
        }
      }
      for (const key of ids) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    if (counts.size)
      genera.push({
        name,
        displayName: genus.displayName ?? name,
        records: Object.fromEntries(counts),
      });
  }
  return periodsSchema.parse({
    events: events.map((e) => ({ ids: e.ids, source: e.source, url: e.url, ...e[lang] })),
    units: [...units.values()],
    genera,
  });
}
