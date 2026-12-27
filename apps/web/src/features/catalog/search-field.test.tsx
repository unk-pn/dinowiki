import { afterEach, expect, test } from 'bun:test';

import { createRef } from 'react';

import { cleanupDom, disposers, setupDom } from '@/shared/testing/test-utils';

import { SearchField } from './search-field';

afterEach(cleanupDom);

test('forwards caller classes, ref and events to the search input alongside its action', async () => {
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
      action={<button>Clear</button>}
      onChange={(event) => values.push(event.currentTarget.value)}
    />
  );
  const input = view.getByRole('textbox');
  if (!(input instanceof HTMLInputElement)) throw new Error('Expected an input');
  expect(ref.current).toBe(input);
  expect(input.id).toBe('search');
  expect(input.classList.contains('external')).toBe(true);
  expect(input.classList.contains('control')).toBe(true);
  expect(view.getByRole('button').textContent).toBe('Clear');
  fireEvent.change(input, { target: { value: 'Aard' } });
  expect(values).toEqual(['Aard']);
  view.rerender(<SearchField disabled ref={ref} />);
  expect(ref.current?.disabled).toBe(true);
});
