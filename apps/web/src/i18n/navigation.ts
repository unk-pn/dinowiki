import { createNavigation } from 'next-intl/navigation';

import { routing } from './routing';

export const { Link, getPathname } = createNavigation(routing);

// A client transition can outlast the catalog debounce before the URL changes.
export const navigationStart = 'dinowiki:navigation-start';

export function announceNavigation() {
  window.dispatchEvent(new Event(navigationStart));
}
