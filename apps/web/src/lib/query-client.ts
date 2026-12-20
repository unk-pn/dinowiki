import { environmentManager, QueryClient } from '@tanstack/react-query';
import { PaleoHttpError } from './paleo-api';

function createQueryClient() {
  const server = environmentManager.isServer();
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15 * 60 * 1000,
        gcTime: server ? Infinity : 60 * 60 * 1000,
        retry: server
          ? false
          : (failureCount, error) =>
              failureCount < 1 &&
              (error instanceof PaleoHttpError
                ? error.status >= 500
                : error instanceof TypeError),
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  if (environmentManager.isServer()) return createQueryClient();
  browserQueryClient ??= createQueryClient();
  return browserQueryClient;
}
