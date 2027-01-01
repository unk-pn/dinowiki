import { afterEach, expect, test } from 'bun:test';

import { createRef } from 'react';

import { cleanupDom, disposers, setupDom } from '@/shared/testing/test-utils';

import { SearchField } from './search-field';
import { TooltipProvider } from './tooltip';

afterEach(cleanupDom);

test('forwards caller classes, ref and events to the search input alongside its hint', async () => {
  setupDom('http://localhost/en/catalog');
  const { cleanup, fireEvent, render } = await import('@testing-library/react/pure');
  disposers.push(cleanup);
  const ref = createRef<HTMLInputElement>();
  const values: string[] = [];
  const view = render(
    <SearchField
      id="search"
      ref={ref}
      className="external"
      value=""
      hint={<kbd>/</kbd>}
      clearLabel="Clear"
      onClear={() => {}}
      onChange={(event) => values.push(event.currentTarget.value)}
    />
  );
  const input = view.getByRole('textbox');
  if (!(input instanceof HTMLInputElement)) throw new Error('Expected an input');
  expect(ref.current).toBe(input);
  expect(input.inputMode).toBe('search');
  expect(input.id).toBe('search');
  expect(input.classList.contains('external')).toBe(true);
  expect(input.classList.contains('control')).toBe(true);
  expect(view.getByText('/').tagName).toBe('KBD');
  fireEvent.change(input, { target: { value: 'Aard' } });
  expect(values).toEqual(['Aard']);
  view.rerender(<SearchField disabled ref={ref} value="" />);
  expect(ref.current?.disabled).toBe(true);
});

test('offers one named clear action only for editable filled searches', async () => {
  setupDom('http://localhost/en/catalog');
  const { cleanup, fireEvent, render } = await import('@testing-library/react/pure');
  disposers.push(cleanup);
  const ref = createRef<HTMLInputElement>();
  const values: string[] = [];
  const props = {
    value: 'Aard',
    clearLabel: 'Clear search',
    onClear: () => values.push('cleared'),
    ref,
    onChange: () => {},
  };
  const view = render(
    <TooltipProvider>
      <SearchField {...props} />
    </TooltipProvider>
  );
  fireEvent.click(view.getByRole('button', { name: 'Clear search' }));
  expect(values).toEqual(['cleared']);
  expect(document.activeElement).toBe(ref.current);
  for (const state of [{ disabled: true }, { readOnly: true }, { value: '' }]) {
    view.rerender(
      <TooltipProvider>
        <SearchField {...props} {...state} />
      </TooltipProvider>
    );
    expect(view.queryByRole('button')).toBeNull();
  }
});
