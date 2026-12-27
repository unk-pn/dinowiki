import { JSDOM } from 'jsdom';
export const disposers: Array<() => void | Promise<void>> = [];
export async function cleanupDom() {
  const errors: unknown[] = [];
  for (const dispose of disposers.splice(0).reverse()) {
    try {
      await dispose();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length) throw new AggregateError(errors, 'DOM cleanup failed');
}

export function setupDom(url: string) {
  if (disposers.length) throw new Error('Unreleased DOM resources before ' + url);
  const dom = new JSDOM('<body/>', { url, pretendToBeVisual: true });
  const previous = new Map<string, PropertyDescriptor | undefined>();
  disposers.push(() => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    dom.window.close();
  });
  for (const key of [
    'window',
    'scrollY',
    'document',
    'location',
    'history',
    'HTMLElement',
    'HTMLInputElement',
    'Node',
    'Element',
    'MutationObserver',
    'CustomEvent',
    'getComputedStyle',
    'addEventListener',
    'removeEventListener',
    'requestAnimationFrame',
    'cancelAnimationFrame',
  ]) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    const value = Reflect.get(dom.window, key);
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value: typeof value === 'function' && /^[a-z]/.test(key) ? value.bind(dom.window) : value,
    });
  }
  const origin = process.env.NEXT_PUBLIC_API_URL;
  process.env.NEXT_PUBLIC_API_URL = 'http://127.0.0.1:5000';
  disposers.push(() => {
    if (origin === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = origin;
  });
  return dom;
}
