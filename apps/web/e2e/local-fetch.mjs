// Loaded only by the production server started by the browser suite.
const request = globalThis.fetch;
globalThis.fetch = function localFetch(input, options) {
  const url = new URL(input instanceof Request ? input.url : input);
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) {
    console.error('Unexpected external request during SSR', url.origin);
    process.exit(1);
  }
  return request(input, options);
};
