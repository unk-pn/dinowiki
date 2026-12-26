export const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:5219';
export const web = process.env.WEB_ORIGIN ?? 'http://localhost:3219';
for (const origin of [api, web]) {
  const url = new URL(origin);
  if (
    !['localhost', '127.0.0.1'].includes(url.hostname) ||
    url.origin !== origin ||
    !url.port ||
    url.protocol !== 'http:'
  )
    throw new Error('Expected a local test origin');
}
