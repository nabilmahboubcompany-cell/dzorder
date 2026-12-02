import { useQuery } from "@tanstack/react-query";
import { getMyWorkspace } from "@/lib/seller-fns";

export function useWorkspace() {
  return useQuery({
    queryKey: ["workspace"],
    queryFn: () => getMyWorkspace(),
    staleTime: 15_000,
  });
}