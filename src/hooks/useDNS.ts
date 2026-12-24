import { useQuery } from '@tanstack/react-query';
import { client, load } from '@/api/client';
import type { components } from '@/api/schema';

export type EnrichedDNSEvent = components['schemas']['EnrichedDNSEvent'];

export function useDNS(jobId?: string) {
  return useQuery({
    queryKey: ['dns', jobId],
    queryFn: async () => (await load(client.GET('/dns', { params: { query: { job_id: jobId, limit: 100 } } }))) || [],
  });
}
