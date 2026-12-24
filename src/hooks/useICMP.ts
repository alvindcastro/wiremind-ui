import { useQuery } from "@tanstack/react-query";
import { client, load } from "@/api/client";

export function useICMP() {
  return useQuery({
    queryKey: ["icmp"],
    queryFn: async () => (await load(client.GET("/icmp", { params: { query: { limit: 100 } } }))) || [],
  });
}
