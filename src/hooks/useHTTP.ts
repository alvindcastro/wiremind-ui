import { useQuery } from "@tanstack/react-query";
import { client, load } from "@/api/client";

export function useHTTP() {
  return useQuery({
    queryKey: ["http"],
    queryFn: async () => (await load(client.GET("/http", { params: { query: { limit: 100 } } }))) || [],
  });
}
