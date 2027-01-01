'use client';

import { ChevronDown } from 'lucide-react';
import { type MouseEvent, type ReactNode, useLayoutEffect, useRef } from 'react';

interface DisclosureProps {
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  reveal?: 'scroll' | 'none';
}

// A full list needs more time than a small control. Keep the viewport and
// panel on the same timeline so scrolling never races the growing document.
const duration = 440;

function revealDistance(summary: HTMLElement, height: number) {
  const bounds = summary.getBoundingClientRect();
  const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const overflow = bounds.bottom + height + 16 - innerHeight;
  return Math.max(0, Math.min(overflow, bounds.top - top));
}

export function Disclosure({ title, meta, children, reveal = 'none' }: DisclosureProps) {
  const indicator = useRef<SVGSVGElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const scrolling = useRef<AbortController | null>(null);

  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      scrolling.current?.abort();
    },
    []
  );

  function handleToggle(event: MouseEvent<HTMLElement>) {
    const summary = event.currentTarget;
    const details = summary.parentElement;
    const content = panel.current;
    if (!(details instanceof HTMLDetailsElement) || !content) return;
    event.preventDefault();
    cancelAnimationFrame(frame.current);
    scrolling.current?.abort();
    // Snapshot the origin once. Each frame applies an absolute offset.
    const startY = Math.round(window.scrollY);
    const opening = !details.open || details.dataset.closing === 'true';
    const startHeight = details.open ? content.getBoundingClientRect().height : 0;
    const startOpacity = details.open ? Number(getComputedStyle(content).opacity) : 0;
    content.style.overflow = 'clip';
    content.style.height = startHeight + 'px';
    details.open = true;
    details.dataset.closing = String(!opening);
    const fullHeight =
      content.firstElementChild?.getBoundingClientRect().height ?? content.scrollHeight;
    const endHeight = opening ? fullHeight : 0;
    // Follow the CSS motion setting even when transitions are disabled globally.
    const instant =
      indicator.current && getComputedStyle(indicator.current).transitionDuration === '0s';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const distance = opening && reveal === 'scroll' ? revealDistance(summary, fullHeight) : 0;
    const controller = new AbortController();
    scrolling.current = controller;
    if (distance > 0) {
      const stopFollowing = () => controller.abort();
      for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
        window.addEventListener(type, stopFollowing, { passive: true, signal: controller.signal });
      }
    }
    const start = performance.now();

    const animate = (now: number) => {
      const t = instant || reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
      const progress = t * t * (3 - 2 * t);
      content.style.height = startHeight + (endHeight - startHeight) * progress + 'px';
      content.style.opacity = String(startOpacity + (Number(opening) - startOpacity) * progress);
      if (distance > 0 && !controller.signal.aborted) {
        window.scrollTo({ top: startY + distance * progress, behavior: 'instant' });
      }
      if (t < 1) {
        frame.current = requestAnimationFrame(animate);
        return;
      }
      controller.abort();
      details.open = opening;
      delete details.dataset.closing;
      content.style.removeProperty('overflow');
      content.style.removeProperty('height');
      content.style.removeProperty('opacity');
    };
    animate(start);
  }

  return (
    <details className="group/disclosure [overflow-anchor:none]">
      <summary
        onClick={handleToggle}
        className="group/trigger flex min-h-11 cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden"
      >
        <span className="min-w-0 flex-1 underline-offset-4 group-hover/trigger:text-brand-text group-hover/trigger:underline group-focus-visible/trigger:text-brand-text group-focus-visible/trigger:underline motion-safe:transition-colors motion-safe:duration-(--quick)">
          {title}
        </span>
        {meta}
        <ChevronDown
          ref={indicator}
          aria-hidden="true"
          className="size-[18px] shrink-0 text-muted-foreground group-hover/trigger:text-brand-text group-focus-visible/trigger:text-brand-text group-[[open]:not([data-closing=true])]/disclosure:rotate-180 motion-safe:transition-transform motion-safe:duration-[320ms]"
        />
      </summary>
      <div ref={panel}>
        <div className="flow-root">{children}</div>
      </div>
    </details>
  );
}
