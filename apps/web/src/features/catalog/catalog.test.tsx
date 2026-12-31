import { afterEach, expect, test } from 'bun:test';

import messages from '@/i18n/messages/en.json';
import { cleanupDom } from '@/shared/testing/test-utils';

import { renderCatalog } from './test-utils';

afterEach(cleanupDom);

test('debounces successive edits and resets pagination', async () => {
  const { change, advance, calls } = await renderCatalog();
  change('A');
  await advance(200);
  change('Aard');
  await advance(299);
  expect(location.search).toBe('?page=2');
  expect(calls).toEqual(['']);
  await advance(1);
  expect(location.search).toBe('?q=Aard');
  expect(calls).toEqual(['', 'Aard']);
});

test('defers searching until composition ends', async () => {
  const { input, change, fireEvent, advance, calls } = await renderCatalog();
  change('A');
  await advance(200);
  fireEvent.compositionStart(input);
  change('Aard');
  await advance(500);
  expect(location.search).toBe('?page=2');
  fireEvent.compositionEnd(input);
  await advance(299);
  expect(location.search).toBe('?page=2');
  expect(calls).toEqual(['']);
  await advance(1);
  expect(location.search).toBe('?q=Aard');
  expect(calls).toEqual(['', 'Aard']);
});

test('ignores a late response from a previous search', async () => {
  const { change, advance, calls, view, resolveLate } = await renderCatalog({
    delayedQuery: 'Aard',
  });
  change('Aard');
  await advance(300);
  expect(view.getByRole('status').textContent).toContain(messages.Catalog.updating);
  expect(view.getByText('Initial')).toBeDefined();
  change('Tyranno');
  await advance(300);
  await advance(1);
  expect(calls).toEqual(['', 'Aard', 'Tyranno']);
  expect(view.getByText('Tyranno')).toBeDefined();
  resolveLate('Aard');
  await advance(1);
  expect(view.getByText('Tyranno')).toBeDefined();
  expect(view.queryByText('Aard')).toBeNull();
  expect(view.queryByRole('alert')).toBeNull();
});

test('preserves previous results and recovers on retry', async () => {
  const { change, advance, view, retry, calls } = await renderCatalog({
    initialQuery: 'Tyranno',
    failOnce: 'none',
  });
  change('none');
  await advance(300);
  await advance(1);
  expect(view.getByRole('alert').textContent).toBe(messages.Catalog.error);
  expect(view.getByText('Tyranno')).toBeDefined();
  await retry();
  expect(await view.findByText(messages.Catalog.empty)).toBeDefined();
  expect(view.queryByRole('alert')).toBeNull();
  expect(calls).toEqual(['Tyranno', 'none', 'none']);
});

test('clears the search and restores input focus', async () => {
  const { view, fireEvent, input, advance, calls } = await renderCatalog({
    initialQuery: 'Tyranno',
  });
  fireEvent.click(view.getByRole('button', { name: messages.Catalog.clear }));
  expect(document.activeElement).toBe(input);
  expect(view.getByDisplayValue('')).toBe(input);
  await advance(300);
  expect(location.search).toBe('');
  expect(calls).toEqual(['Tyranno', '']);
});

test('cancels pending navigation on unmount', async () => {
  const { view, change, advance, calls } = await renderCatalog();
  change('Tyranno');
  await advance(299);
  view.unmount();
  await advance(301);
  expect(location.search).toBe('?page=2');
  expect(calls).toEqual(['']);
});

test('keeps the displayed search, count and links through a prolonged failure', async () => {
  const { view, change, advance, calls, retry } = await renderCatalog({
    initialQuery: 'old',
    total: 50,
    failOnce: 'none',
    gcTime: 1000,
  });
  const next = view.getByRole('link', { name: messages.Pagination.next });
  expect(next.getAttribute('href')).toBe('/en/catalog?q=old&page=2');
  change('none');
  await advance(300);
  await advance(1001);
  expect(location.search).toBe('?q=none');
  expect(view.getByRole('alert').textContent).toBe(messages.Catalog.error);
  expect(view.getByRole('status').textContent).toContain('Genera found: 50');
  expect(view.getByRole('link', { name: messages.Pagination.next })).toBe(next);
  expect(next.getAttribute('href')).toBe('/en/catalog?q=old&page=2');
  await retry();
  await view.findByText(messages.Catalog.empty);
  expect(view.queryByRole('alert')).toBeNull();
  expect(view.queryByRole('link', { name: messages.Pagination.next })).toBeNull();
  expect(calls).toEqual(['old', 'none', 'none']);
});

test('distinguishes initial loading from an interrupted update', async () => {
  const { view, change, advance, resolveLate, calls } = await renderCatalog({
    initialQuery: 'first',
    delayedQuery: 'first',
  });
  expect(view.getByRole('status').textContent).toBe(messages.Catalog.loading);
  expect(view.queryByRole('alert')).toBeNull();
  change('second');
  await advance(301);
  await advance(1);
  resolveLate('first');
  await advance(1);
  expect(view.getByText('second')).toBeDefined();
  expect(view.queryByText('first')).toBeNull();
  expect(calls).toEqual(['first', 'second']);
});

test('retains the current result on a same-key refresh failure', async () => {
  const { view, refreshWithError, calls, retry } = await renderCatalog({ initialQuery: 'Aard' });
  await refreshWithError();
  expect(view.getByRole('alert').textContent).toBe(messages.Catalog.error);
  expect(view.getByText('Aard')).toBeDefined();
  await retry();
  await view.findByText('Aard');
  expect(view.queryByRole('alert')).toBeNull();
  expect(calls).toEqual(['Aard', 'Aard', 'Aard']);
});

test('shows only an error on initial failure until retry', async () => {
  const { view, advance, retry, calls } = await renderCatalog({
    initialQuery: 'none',
    failOnce: 'none',
  });
  await advance(1);
  expect(view.getByRole('alert').textContent).toBe(messages.Catalog.error);
  expect(view.queryByText(messages.Catalog.empty)).toBeNull();
  await retry();
  await view.findByText(messages.Catalog.empty);
  expect(calls).toEqual(['none', 'none']);
});

for (const historyState of [
  null,
  42,
  { router: 'kept' },
  { dinowikiCatalogEntry: 42, router: 'kept' },
  { dinowikiCatalogEntry: 'valid', router: 'kept' },
]) {
  test('initializes the position key for ' + JSON.stringify(historyState), async () => {
    await renderCatalog({ historyState });
    const state: unknown = history.state;
    expect(state).toMatchObject({ dinowikiCatalogEntry: expect.any(String) });
    if (historyState && typeof historyState === 'object') {
      expect(state).toMatchObject({ router: 'kept' });
      if (historyState.dinowikiCatalogEntry === 'valid') expect(state).toEqual(historyState);
    }
  });
}

test('hydrates an edited search exactly once in Strict Mode', async () => {
  const { input, advance, calls } = await renderCatalog({ earlyInput: 'Tyranno' });
  expect(document.activeElement).toBe(input);
  await advance(299);
  expect(location.search).toBe('?page=2');
  await advance(1);
  expect(location.search).toBe('?q=Tyranno');
  await advance(400);
  expect(calls.filter((q) => q === 'Tyranno')).toHaveLength(1);
  expect(document.activeElement).toBe(input);
});
