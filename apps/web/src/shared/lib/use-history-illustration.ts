import { type RefObject, useLayoutEffect } from 'react';

// React handles Link transitions. History traversal uses popstate outside React transitions.
export function useHistoryIllustration(
  ref: RefObject<HTMLSpanElement | null>,
  id: string,
  detail: boolean
) {
  useLayoutEffect(() => {
    const source = ref.current;
    if (!source || !detail || !document.startViewTransition) return;
    let started = false;
    function restore() {
      const origin: unknown = history.state?.originGenus;
      if (
        !source ||
        started ||
        typeof origin !== 'string' ||
        !location.pathname.endsWith('/catalog') ||
        !window.matchMedia('(prefers-reduced-motion: no-preference)').matches
      )
        return;
      // Don't register a second snapshot while React is capturing the hero.
      if (getComputedStyle(source).viewTransitionName !== 'none') return;
      const bounds = source.getBoundingClientRect();
      const image = source.querySelector('img');
      if (!image?.naturalWidth || bounds.bottom <= 0 || bounds.top >= innerHeight) return;
      started = true;
      const name = 'work-' + id;

      // React may hide the outgoing route before the browser takes its snapshot.
      // Keep just the already decoded image at its last viewport coordinates.
      const copy = document.createElement('img');
      copy.alt = '';
      copy.src = image.currentSrc;
      Object.assign(copy.style, {
        position: 'fixed',
        pointerEvents: 'none',
        objectFit: 'contain',
        background: getComputedStyle(source).backgroundColor,
        left: bounds.left + 'px',
        top: bounds.top + 'px',
        width: bounds.width + 'px',
        height: bounds.height + 'px',
        viewTransitionName: name,
        viewTransitionClass: 'genus-work',
        zIndex: '10',
      });
      const controller = new AbortController();
      document.body.append(copy);
      const timeout = window.setTimeout(cancel, 500);
      function cancel() {
        controller.abort();
        clearTimeout(timeout);
        copy.remove();
      }
      window.addEventListener(
        'catalog-restored',
        () => {
          const target = document.querySelector<HTMLElement>(
            '[data-catalog-genus="' +
              CSS.escape(origin) +
              '"] [data-illustration="' +
              CSS.escape(id) +
              '"]'
          );
          const next = target?.querySelector('img');
          function animate() {
            if (
              controller.signal.aborted ||
              !target ||
              !next?.naturalWidth ||
              !target.getClientRects().length
            ) {
              cancel();
              return;
            }
            next.style.visibility = 'hidden';
            const transition = document.startViewTransition(() => {
              cancel();
              next.style.removeProperty('visibility');
              target.style.viewTransitionName = name;
              target.style.viewTransitionClass = 'genus-work';
            });
            void transition.ready.catch(() => undefined);
            void transition.finished.finally(() => {
              next.style.removeProperty('visibility');
              target.style.removeProperty('view-transition-name');
              target.style.removeProperty('view-transition-class');
              cancel();
            });
          }
          if (next && !next.naturalWidth)
            next.addEventListener('load', animate, { once: true, signal: controller.signal });
          else animate();
        },
        { once: true, signal: controller.signal }
      );
    }
    window.addEventListener('popstate', restore, true);
    return () => {
      // App Router can detach this route synchronously in its own popstate handler.
      restore();
      window.removeEventListener('popstate', restore, true);
    };
  }, [detail, id, ref]);
}
