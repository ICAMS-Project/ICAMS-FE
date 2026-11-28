import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/shared/constants";
import { healthService } from "../services";
import type { AiHealthQueryParams } from "../types";

interface HealthQueryOptions {
  enabled?: boolean;
  refetchInterval?: number | false;
}

export function useDbHealth(options?: HealthQueryOptions) {
  return useQuery({
    queryKey: QUERY_KEYS.HEALTH_DB,
    queryFn: () => healthService.getDbHealth(),
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
    retry: false,
  });
}

export function useRabbitMqHealth(options?: HealthQueryOptions) {
  return useQuery({
    queryKey: QUERY_KEYS.HEALTH_RABBITMQ,
    queryFn: () => healthService.getRabbitMqHealth(),
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
    retry: false,
  });
}

export function useRustFsHealth(options?: HealthQueryOptions) {
  return useQuery({
    queryKey: QUERY_KEYS.HEALTH_RUSTFS,
    queryFn: () => healthService.getRustFsHealth(),
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
    retry: false,
  });
}

export function useAiHealth(options?: HealthQueryOptions & AiHealthQueryParams) {
  const probe = options?.probe ?? true;
  const strict = options?.strict ?? false;
  return useQuery({
    queryKey: [...QUERY_KEYS.HEALTH_AI, { probe, strict }],
    queryFn: () => healthService.getAiHealth({ probe, strict }),
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
    retry: false,
  });
}

export function useSystemHealth(options?: HealthQueryOptions) {
  const dbQuery = useDbHealth(options);
  const rabbitMqQuery = useRabbitMqHealth(options);
  const rustFsQuery = useRustFsHealth(options);
  const aiQuery = useAiHealth(options);

  const isLoading =
    dbQuery.isLoading ||
    rabbitMqQuery.isLoading ||
    rustFsQuery.isLoading ||
    aiQuery.isLoading;
  const isFetching =
    dbQuery.isFetching ||
    rabbitMqQuery.isFetching ||
    rustFsQuery.isFetching ||
    aiQuery.isFetching;

  const refetchAll = () => {
    void dbQuery.refetch();
    void rabbitMqQuery.refetch();
    void rustFsQuery.refetch();
    void aiQuery.refetch();
  };

  return {
    dbQuery,
    rabbitMqQuery,
    rustFsQuery,
    aiQuery,
    isLoading,
    isFetching,
    refetchAll,
  };
}
