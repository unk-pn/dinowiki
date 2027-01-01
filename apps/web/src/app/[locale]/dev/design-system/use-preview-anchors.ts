import { type MouseEvent, type RefObject, useEffect, useState } from 'react';

export function usePreviewAnchors(main: RefObject<HTMLElement | null>) {
  const [hash, setHash] = useState('');

  useEffect(() => {
    const sync = () => setHash(location.hash);
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    sync();
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  function followPreviewAnchor(event: MouseEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    const fragment = link?.hash;
    if (!fragment) return;
    const target = document.getElementById(fragment.slice(1));
    if (!target) return;

    event.preventDefault();
    // Keep the App Router state on this entry so path-level Back can restore it.
    history.replaceState(history.state, '', fragment);
    setHash(fragment);

    if (target === main.current) target.focus({ preventScroll: true });
    target.scrollIntoView();
  }
  return { hash, followPreviewAnchor };
}
