import { afterEach, expect, test } from 'bun:test';

import { cleanupDom, disposers, setupDom } from '@/shared/testing/test-utils';

afterEach(cleanupDom);

test('releases the header measurement and observes the next header on remount', async () => {
  setupDom('http://localhost/en');
  const { renderHook, cleanup } = await import('@testing-library/react/pure');
  const { useShellHeaderHeight } = await import('./use-shell-header-height');
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'ResizeObserver');
  const observed = new Set<Element>();
  class HeaderObserver {
    observe(element: Element) {
      observed.add(element);
    }
    disconnect() {
      observed.clear();
    }
  }
  Object.defineProperty(globalThis, 'ResizeObserver', {
    configurable: true,
    value: HeaderObserver,
  });
  disposers.push(() => {
    if (previous) Object.defineProperty(globalThis, 'ResizeObserver', previous);
    else Reflect.deleteProperty(globalThis, 'ResizeObserver');
  }, cleanup);

  const height = () => document.documentElement.style.getPropertyValue('--shell-header-height');
  for (const size of [52, 80]) {
    const header = document.createElement('header');
    Object.defineProperty(header, 'offsetHeight', { value: size });
    const ref = { current: header };
    const view = renderHook(() => useShellHeaderHeight(ref));
    expect(observed.has(header)).toBe(true);
    expect(height()).toBe(size + 'px');
    view.unmount();
    expect(observed.size).toBe(0);
    expect(height()).toBe('');
  }
});
