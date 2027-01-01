'use client';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react';

import { cn } from '@/shared/lib/utils';

import { createMotion } from './motion';
import { initialTopic } from './sheet-transform';
import { styles as s } from './styles';

const topics = ['data', 'images', 'tech', 'community'] as const;
interface DeskProps {
  artwork: ReactNode;
  panels: Record<(typeof topics)[number], ReactNode>;
}
function fromHash() {
  if (!location.hash) return initialTopic;
  return Math.max(
    0,
    topics.findIndex((key) => '#' + key === location.hash.toLowerCase())
  );
}
export function Desk({ artwork, panels }: DeskProps) {
  const t = useTranslations('Credits');
  const desk = useRef<HTMLDivElement>(null);
  const motion = useRef<ReturnType<typeof createMotion> | null>(null);
  const [active, setActive] = useState(initialTopic);
  const current = useRef(initialTopic);
  function choose(index: number) {
    if (current.current === index) return;
    current.current = index;
    setActive(index);
    motion.current?.select(index, true);
    const hash = '#' + topics[index];
    try {
      history.pushState(null, '', hash);
    } catch {
      // Browsers may rate-limit history updates during rapid key repeats.
      location.hash = hash;
    }
  }
  useLayoutEffect(() => {
    const root = desk.current;
    if (!root) return;
    const initial = fromHash();
    current.current = initial;
    setActive(initial);
    const controller = createMotion(root, initial, choose);
    motion.current = controller;
    const restore = () => {
      if (location.hash === '#main-content') return;
      const index = fromHash();
      if (current.current === index) return;
      if (root.contains(document.activeElement))
        root
          .querySelectorAll<HTMLButtonElement>('[role=tab]')
          [index]?.focus({ preventScroll: true });
      current.current = index;
      setActive(index);
      controller.select(index, false);
    };
    window.addEventListener('hashchange', restore);
    window.addEventListener('popstate', restore);
    return () => {
      controller.dispose();
      motion.current = null;
      window.removeEventListener('hashchange', restore);
      window.removeEventListener('popstate', restore);
    };
  }, []);
  function handleKey(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const next = (i + 1) % 4,
      previous = (i + 3) % 4;
    const targets: Record<string, number> = {
      ArrowDown: next,
      ArrowRight: next,
      ArrowUp: previous,
      ArrowLeft: previous,
      Home: 0,
      End: 3,
    };
    const index = targets[event.key];
    if (index === undefined) return;
    event.preventDefault();
    desk.current
      ?.querySelectorAll<HTMLButtonElement>('[role=tab]')
      [index]?.focus({ preventScroll: true });
    choose(index);
  }
  return (
    <div ref={desk} className={s.desk}>
      <div className={s.leaves}>
        <div className={s.index}>
          {artwork}
          <div className={s.tabs} role="tablist" aria-label={t('tabs')} aria-orientation="vertical">
            {topics.map((key, i) => (
              <button
                type="button"
                className={s.choice}
                key={key}
                role="tab"
                id={'tab-' + key}
                aria-controls={'panel-' + key}
                tabIndex={active === i ? 0 : -1}
                aria-selected={active === i}
                onClick={() => choose(i)}
                onKeyDown={(event) => handleKey(event, i)}
              >
                <span className={s.guide} aria-hidden="true" />
                <span>{t(key)}</span>
              </button>
            ))}
            <span data-marker="" className={s.marker} aria-hidden="true">
              <i />
            </span>
          </div>
        </div>
      </div>
      <div className={s.reading}>
        {topics.map((key, i) => (
          <section
            key={key}
            id={'panel-' + key}
            role="tabpanel"
            aria-labelledby={'tab-' + key}
            aria-hidden={active !== i}
            inert={active !== i}
            tabIndex={active === i ? 0 : -1}
            className={cn(s.panel, active === i && s.current)}
          >
            {panels[key]}
          </section>
        ))}
      </div>
    </div>
  );
}
