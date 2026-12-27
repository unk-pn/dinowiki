'use client';

import { Button } from '@/components/ui/button';
import { Sun, Moon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { flushSync } from 'react-dom';
import { useRef, useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

// During a root snapshot both engines may hit-test the page as <html>.
// Forward only clicks inside the original control, never native button clicks.
function captureRepeat(button: HTMLButtonElement) {
  function repeat(event: MouseEvent) {
    if (event.target !== document.documentElement || !button.isConnected)
      return;
    const { left, right, top, bottom } = button.getBoundingClientRect();
    if (
      event.clientX >= left &&
      event.clientX < right &&
      event.clientY >= top &&
      event.clientY < bottom
    )
      button.click();
  }
  document.addEventListener('click', repeat);
  return () => document.removeEventListener('click', repeat);
}

function clearReveal(root: HTMLElement) {
  delete root.dataset.reveal;
  for (const property of ['--reveal-x', '--reveal-y', '--reveal-reach']) {
    root.style.removeProperty(property);
  }
}

interface Reveal {
  transition: ViewTransition;
  target: string;
  animation?: Animation;
}

export function ThemeToggle() {
  const t = useTranslations('Theme');
  const active = useRef<Reveal | null>(null);
  const { setTheme, resolvedTheme } = useTheme();
  const hydrated = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const dark = hydrated && resolvedTheme === 'dark';
  const label = hydrated ? t(dark ? 'toLight' : 'toDark') : t('label');
  function toggle(button: HTMLButtonElement) {
    const target =
      (active.current?.target ?? resolvedTheme) === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    const previous = active.current;
    if (
      !document.startViewTransition ||
      !matchMedia('(prefers-reduced-motion: no-preference)').matches
    ) {
      active.current = null;
      previous?.transition.skipTransition();
      clearReveal(root);
      setTheme(target);
      return;
    }
    // A replacement snapshot would capture the entire destination, even the
    // part still hidden by the circle. Reverse the existing pair in place.
    if (previous && previous.animation?.playState !== 'finished') {
      previous.target = target;
      previous.animation?.reverse();
      return;
    }
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reach = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y)
    );
    root.style.setProperty('--reveal-x', x + 'px');
    root.style.setProperty('--reveal-y', y + 'px');
    root.style.setProperty('--reveal-reach', reach + 'px');
    root.dataset.reveal = '';
    try {
      const transition = document.startViewTransition(() => {
        if (active.current?.transition !== transition) return;
        if (active.current.target !== target) {
          setTheme(active.current.target);
          transition.skipTransition();
          return;
        }
        flushSync(() => setTheme(target));
        if (!root.classList.contains(target)) transition.skipTransition();
      });
      const reveal: Reveal = { transition, target };
      const release = captureRepeat(button);
      active.current = reveal;
      function commit() {
        if (active.current !== reveal) return;
        if (!root.classList.contains(reveal.target))
          flushSync(() => setTheme(reveal.target));
      }
      void transition.ready.then(
        () => {
          if (active.current !== reveal) return;
          const animation = document
            .getAnimations()
            .find(
              (a) =>
                a instanceof CSSAnimation && a.animationName === 'theme-reveal'
            );
          if (!animation) return;
          reveal.animation = animation;
          // Commit the source theme before the reversed snapshot disappears.
          void animation.finished.then(commit, () => {});
          if (reveal.target !== target) animation.reverse();
        },
        () => {}
      );
      function finish() {
        release();
        if (active.current !== reveal) return;
        commit();
        active.current = null;
        clearReveal(root);
      }
      void transition.finished.then(finish, finish);
    } catch {
      active.current = null;
      clearReveal(root);
      setTheme(target);
    }
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      disabled={!hydrated}
      onClick={(event) => toggle(event.currentTarget)}
    >
      <Moon className="size-5 dark:hidden" aria-hidden="true" />
      <Sun className="hidden size-5 dark:block" aria-hidden="true" />
    </Button>
  );
}
