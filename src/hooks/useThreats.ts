import { useQuery } from '@tanstack/react-query';
import { client, load } from '@/api/client';
import { components } from '@/api/schema';

type EnrichedFlow = components['schemas']['EnrichedFlow'];

export function useThreats(params?: {
  limit?: number;
}) {
  return useQuery({
    queryKey: ['threats', params],
    queryFn: async () => {
      const data = await load(client.GET('/threats', { params: { query: params } }));
      return data as EnrichedFlow[];
    },
  });
}
