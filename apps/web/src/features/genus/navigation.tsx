import { type ReactNode, useSyncExternalStore } from 'react';

import { TextLink } from '@/shared/components/ui/text-link';

export const tabs = ['overview', 'time', 'taxonomy', 'species', 'finds', 'sources'] as const;
export type Tab = (typeof tabs)[number];
function subscribe(update: () => void) {
  window.addEventListener('popstate', update);
  window.addEventListener('genus-change', update);
  return () => {
    window.removeEventListener('popstate', update);
    window.removeEventListener('genus-change', update);
  };
}
function search() {
  return window.location.search;
}
function serverSearch() {
  return '';
}
export function useSection() {
  const params = new URLSearchParams(useSyncExternalStore(subscribe, search, serverSearch));
  const tab = tabs.find((value) => value === params.get('tab')) ?? 'overview';
  return { tab, params };
}
export function address(tab: Tab, values: Record<string, string> = {}) {
  const params = new URLSearchParams(location.search);
  params.set('tab', tab);
  params.delete('species');
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  return '?' + params.toString();
}
export function navigate(tab: Tab, values: Record<string, string> = {}, replace = false) {
  history[replace ? 'replaceState' : 'pushState']({}, '', address(tab, values));
  window.dispatchEvent(new window.Event('genus-change'));
}
interface JumpProps {
  tab: Tab;
  children: ReactNode;
  values?: Record<string, string>;
}
export function Jump({ tab, children, values }: JumpProps) {
  return (
    <TextLink
      href={'?' + new URLSearchParams({ tab, ...values })}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
          return;
        event.preventDefault();
        navigate(tab, values);
      }}
    >
      {children}
    </TextLink>
  );
}
