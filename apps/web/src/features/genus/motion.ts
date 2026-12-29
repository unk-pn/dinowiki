import type { gsap as MotionEngine } from 'gsap';
import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
export function usePanelMotion(ref: RefObject<HTMLElement | null>, key: string) {
  const engine = useRef<typeof MotionEngine | null>(null);
  useEffect(() => {
    let active = true;
    if (window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) {
      void import('gsap')
        .then((module) => {
          if (active) engine.current = module.gsap;
        })
        .catch(() => {
          engine.current = null;
        });
    }
    return () => {
      active = false;
    };
  }, []);
  const previous = useRef<number>(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return;
    const gsap = engine.current;
    const height = element.offsetHeight;
    const before = previous.current;
    const animation =
      before && gsap
        ? gsap.fromTo(
            element,
            { height: before, opacity: 0.72, overflow: 'clip' },
            {
              height,
              opacity: 1,
              duration: 0.24,
              ease: 'power2.out',
              clearProps: 'height,opacity,overflow',
            }
          )
        : undefined;
    return () => {
      previous.current = element.offsetHeight;
      animation?.revert();
    };
  }, [ref, key]);
}
