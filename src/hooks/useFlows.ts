import { useQuery } from '@tanstack/react-query';
import { client, load } from '@/api/client';
import { components } from '@/api/schema';

type EnrichedFlow = components['schemas']['EnrichedFlow'];

export function useFlows(params?: {
  limit?: number;
  job_id?: string;
  src_ip?: string;
  dst_ip?: string;
  protocol?: string;
}) {
  return useQuery({
    queryKey: ['flows', params],
    queryFn: async () => {
      const data = await load(client.GET('/flows', { params: { query: params } }));
      return data as EnrichedFlow[];
    },
  });
}
