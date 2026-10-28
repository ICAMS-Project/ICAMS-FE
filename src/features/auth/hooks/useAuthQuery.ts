import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/shared/constants";
import { authService } from "../services";
import { useAuthStore } from "../store";
import type { CurrentUser } from "../types";

export interface UseGetMeQueryOptions {
  enabled?: boolean;
}

/**
 * Hook truy vấn thông tin tài khoản hiện tại qua endpoint GET /auth/me
 */
export function useGetMeQuery(options?: UseGetMeQueryOptions) {
  const access_token = useAuthStore((state) => state.access_token);
  const setUser = useAuthStore((state) => state.setUser);

  return useQuery<CurrentUser>({
    queryKey: QUERY_KEYS.AUTH_ME,
    queryFn: async () => {
      const user = await authService.getMe();
      if (user) {
        setUser(user);
      }
      return user;
    },
    enabled: options?.enabled !== undefined ? options.enabled : !!access_token,
    staleTime: 5 * 60 * 1000, // Cache trong 5 phút
    retry: 1,
  });
}

/**
 * Alias ngắn gọn cho useGetMeQuery
 */
export const useMe = useGetMeQuery;
export const useCurrentUser = useGetMeQuery;
