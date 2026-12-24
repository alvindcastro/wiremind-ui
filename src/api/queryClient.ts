import { QueryCache, QueryClient } from '@tanstack/react-query';
import { apiKey } from './apiKey';
import { ApiError } from './client';

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError(error) {
      if (error instanceof ApiError && error.status === 401) {
        apiKey.ask(apiKey.get() ? error.message : '');
      }
    },
  }),
  defaultOptions: {
    queries: {
      // Asking again does not change a refusal.
      retry: (failures, error) => failures < 3 && !(error instanceof ApiError && error.status < 500),
    },
  },
});
