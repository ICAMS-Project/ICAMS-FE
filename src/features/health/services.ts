import apiClient from "@/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants";
import type {
  AiHealthQueryParams,
  AiHealthResponse,
  DbHealthResponse,
  RabbitMqHealthResponse,
  RustFsHealthResponse,
} from "./types";

export const healthService = {
  // Kiểm tra kết nối PostgreSQL DB - GET /health/db
  async getDbHealth(): Promise<DbHealthResponse> {
    const response = await apiClient.get<DbHealthResponse>(
      API_ENDPOINTS.HEALTH.DB
    );
    return response as unknown as DbHealthResponse;
  },

  // Kiểm tra kết nối RabbitMQ - GET /health/rabbitmq
  async getRabbitMqHealth(): Promise<RabbitMqHealthResponse> {
    const response = await apiClient.get<RabbitMqHealthResponse>(
      API_ENDPOINTS.HEALTH.RABBITMQ
    );
    return response as unknown as RabbitMqHealthResponse;
  },

  // Kiểm tra kết nối RustFS S3 - GET /health/rustfs
  async getRustFsHealth(): Promise<RustFsHealthResponse> {
    const response = await apiClient.get<RustFsHealthResponse>(
      API_ENDPOINTS.HEALTH.RUSTFS
    );
    return response as unknown as RustFsHealthResponse;
  },

  // Kiểm tra sức khỏe AI Gateway & PM2 AI Workers - GET /health/ai
  async getAiHealth(params?: AiHealthQueryParams): Promise<AiHealthResponse> {
    const response = await apiClient.get<AiHealthResponse>(
      API_ENDPOINTS.HEALTH.AI,
      {
        params: {
          probe: params?.probe ?? true,
          strict: params?.strict ?? false,
        },
      }
    );
    return response as unknown as AiHealthResponse;
  },
};
