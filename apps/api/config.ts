const apiHost = '127.0.0.1';
const apiPort = Number(process.env.API_PORT);
const webOrigin = process.env.WEB_ORIGIN;

if (!Number.isInteger(apiPort) || apiPort < 1 || apiPort > 65535) {
  throw new Error('API_PORT must be an integer between 1 and 65535.');
}

const webUrl = webOrigin ? URL.parse(webOrigin) : null;
if (
  !webUrl ||
  !['http:', 'https:'].includes(webUrl.protocol) ||
  webUrl.origin !== webOrigin
) {
  throw new Error(
    'WEB_ORIGIN must be an HTTP(S) origin, such as http://localhost:3000.'
  );
}

const allowedWebOrigin = webUrl.origin;

export { apiHost, apiPort, allowedWebOrigin };
