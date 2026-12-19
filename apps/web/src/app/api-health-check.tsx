'use client';

import { useState } from 'react';

const apiUrl = process.env.NEXT_PUBLIC_API_URL;

type HealthCheck =
  | { status: 'idle' | 'checking' | 'success' }
  | { status: 'error'; message: string };

export function ApiHealthCheck() {
  const [check, setCheck] = useState<HealthCheck>({ status: 'idle' });
  const isChecking = check.status === 'checking';

  async function checkApi() {
    if (!apiUrl) {
      setCheck({ status: 'error', message: 'The API URL is not configured.' });
      return;
    }

    setCheck({ status: 'checking' });

    try {
      const response = await fetch(new URL('/api/health', apiUrl), {
        cache: 'no-store',
      });

      if (!response.ok) {
        setCheck({
          status: 'error',
          message: `The API returned HTTP ${response.status}.`,
        });
        return;
      }

      const data = await response.json();
      if (data?.status !== 'ok') {
        setCheck({ status: 'error', message: 'Unexpected API response.' });
        return;
      }

      setCheck({ status: 'success' });
    } catch {
      setCheck({ status: 'error', message: 'Could not reach the API.' });
    }
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={checkApi}
        disabled={isChecking}
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-wait disabled:opacity-70 dark:bg-emerald-300 dark:text-emerald-950 dark:hover:bg-emerald-200 dark:focus-visible:outline-emerald-300"
      >
        {isChecking ? 'Checking…' : 'Health check'}
      </button>

      <p role="status" className="mt-3 min-h-5 text-sm leading-5">
        {isChecking && <span className="sr-only">Checking the API…</span>}
        {check.status === 'success' && (
          <span className="font-medium text-emerald-800 dark:text-emerald-300">
            The API is online.
          </span>
        )}
        {check.status === 'error' && (
          <span className="font-medium text-red-700 dark:text-red-300">
            {check.message}
          </span>
        )}
      </p>
    </div>
  );
}
