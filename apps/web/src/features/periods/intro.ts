import { useTranslations } from 'next-intl';
import { type RefObject, useLayoutEffect } from 'react';

import type { Interval, PeriodsData } from '@dinowiki/contracts';

export function ancestors(units: Interval[], unit?: Interval) {
  const chain: Interval[] = [];
  let id = unit?.parent;
  while (id) {
    const parent = units.find((x) => x.id === id);
    if (!parent) break;
    chain.unshift(parent);
    id = parent.parent;
  }
  return chain;
}

type Translate = ReturnType<typeof useTranslations<'Periods'>>;

export function instruction(unit: Interval | undefined, t: Translate) {
  if (!unit) return t('choosePeriod');
  if (unit.kind === 'period') return t('chooseEpoch');
  if (unit.kind === 'epoch') return t('chooseStage');
  return t('adjacent');
}

export function intervalNote(unit: Interval | undefined, data: PeriodsData, t: Translate) {
  if (!unit) return t('intro');
  if (unit.note) return unit.note;
  const children = data.units.filter((x) => x.parent === unit.id);
  if (children.length) return t('subdivisions', { names: children.map((x) => x.name).join(', ') });
  return data.genera.some((x) => x.records[unit.id]) ? t('assigned') : t('none');
}

export function useIntroHeight(
  intro: RefObject<HTMLElement | null>,
  data: PeriodsData,
  locale: string
) {
  const t = useTranslations('Periods');
  const { units } = data;
  useLayoutEffect(() => {
    const live = intro.current;
    if (!live) return;
    const copy = live;
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format;
    let width = 0;
    function measure() {
      width = copy.getBoundingClientRect().width;
      if (!matchMedia('(max-width:780px)').matches || !width) {
        copy.style.removeProperty('--copy-height');
        return;
      }
      const ghost = copy.cloneNode(true);
      if (!(ghost instanceof HTMLElement)) return;
      ghost.inert = true;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      Object.assign(ghost.style, {
        width: width + 'px',
        minHeight: '0',
        visibility: 'hidden',
        position: 'absolute',
        top: '0',
        left: '0',
      });
      const title = ghost.querySelector('h1'),
        range = ghost.querySelector('.b-range'),
        note = ghost.querySelector('.b-note'),
        direct = ghost.querySelector('.b-direct'),
        trail = ghost.querySelector('nav');
      if (!title || !range || !note || !direct || !trail) return;
      copy.after(ghost);
      let height = 0;
      for (const u of [undefined, ...units]) {
        title.textContent = u?.name ?? t('overview');
        range.textContent = u
          ? format(u.older) + '–' + format(u.younger) + ' ' + t('age')
          : t('eraLong');
        if (u) {
          const small = document.createElement('small');
          small.textContent = t('duration', { years: format(u.older - u.younger) });
          range.append(small);
        }
        note.textContent = intervalNote(u, data, t);
        direct.textContent = instruction(u, t);
        trail.textContent = u
          ? [t('era'), ...ancestors(units, u).map((x) => x.name), t(u.kind)].join(' / ')
          : t('title');
        height = Math.max(height, ghost.getBoundingClientRect().height);
      }
      ghost.remove();
      copy.style.setProperty('--copy-height', Math.ceil(height) + 'px');
    }
    const observer = new ResizeObserver(() => {
      if (copy.getBoundingClientRect().width !== width) measure();
    });
    observer.observe(copy);
    measure();
    void document.fonts.ready.then(() => {
      if (copy.isConnected) measure();
    });
    return () => observer.disconnect();
  }, [intro, units, data, t, locale]);
}
