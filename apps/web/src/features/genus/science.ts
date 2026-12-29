import type { GenusSpecies, NumericRange, Stage, VocabularyResponse } from '@dinowiki/contracts';
export function labels(keys: string[], vocabulary: VocabularyResponse | undefined, group: string) {
  return keys
    .map((key) => {
      const entries = vocabulary?.[group];
      return entries && Object.hasOwn(entries, key) ? (entries[key] ?? key) : key;
    })
    .join(', ');
}
export function number(value: number, locale: string) {
  return value.toLocaleString(locale, {
    maximumSignificantDigits: 15,
    useGrouping: Math.abs(value) >= 10000,
  });
}
export function range(value: NumericRange, locale: string) {
  return (
    number(value.min, locale) + (value.max === value.min ? '' : '–' + number(value.max, locale))
  );
}
export function valid(
  period: GenusSpecies['period']
): period is GenusSpecies['period'] & { fromMa: number; toMa: number } {
  return (
    period.fromMa !== null &&
    period.toMa !== null &&
    period.fromMa >= period.toMa &&
    period.toMa >= 0 &&
    Number.isFinite(period.fromMa)
  );
}
export function relation(period: GenusSpecies['period'], stage: Stage) {
  if (!valid(period)) return 'unknown';
  const diff = Math.min(period.fromMa, stage.fromMa) - Math.max(period.toMa, stage.toMa);
  if (diff < 0) return 'apart';
  if (period.fromMa === period.toMa)
    return period.fromMa === stage.fromMa || period.fromMa === stage.toMa ? 'edge' : 'point';
  return diff === 0 ? 'touch' : 'overlap';
}

export function shortName(name: string) {
  return name.replace(/^([A-Z])[a-z]+ /, '$1. ');
}
