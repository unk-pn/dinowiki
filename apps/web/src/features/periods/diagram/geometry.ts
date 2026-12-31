import type { Interval } from '@dinowiki/contracts';

export interface Camera {
  young: number;
  span: number;
  h: number;
}

export interface Position {
  weight: number;
  nameWeight: number;
  label: number;
  anchor: number;
}

export interface Row extends Position {
  u: Interval;
  el: HTMLButtonElement;
  pick: HTMLElement;
  lead: SVGPathElement;
  i: number;
}

export function at<T>(a: T[], i: number): T {
  const value = a.at(i);
  if (value === undefined) throw new Error('Missing layer');
  return value;
}

export function clamp(value: number, lower = 0, upper = 1) {
  return Math.max(lower, Math.min(value, upper));
}

export function mix(from: number, to: number, progress: number) {
  return from + (to - from) * progress;
}

export function smooth(progress: number) {
  const t = clamp(progress);
  return t * t * (3 - 2 * t);
}
