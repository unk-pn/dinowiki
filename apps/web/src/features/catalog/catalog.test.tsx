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
