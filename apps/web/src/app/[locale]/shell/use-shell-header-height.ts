import { type RefObject, useEffect } from 'react';

export function useShellHeaderHeight(header: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--shell-header-height', element.offsetHeight + 'px');
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    return () => {
      observer.disconnect();
      root.style.removeProperty('--shell-header-height');
    };
  }, [header]);
}
