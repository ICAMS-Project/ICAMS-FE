export type HealthStatus = "ok" | "error" | string;

export interface BaseHealthResponse {
  service: string;
  status: HealthStatus;
  alive: boolean;
  latencyMs: number;
  message?: string;
  checkedAt: string;
}

export interface DbHealthResponse extends BaseHealthResponse {
  service: "postgres" | string;
  host: string;
  port: number;
  database: string;
  serverTime: string;
}

export interface RabbitMqQueues {
  voice: string;
  tra: string;
  identification: string;
  audio: string;
  stt: string;
  llm: string;
  [key: string]: string;
}

export interface RabbitMqHealthResponse extends BaseHealthResponse {
  service: "rabbitmq" | string;
  host: string;
  port: number;
  queues: RabbitMqQueues;
}

export interface RustFsBucket {
  name: string;
  creationDate: string;
}

export interface RustFsHealthResponse extends BaseHealthResponse {
  service: "rustfs" | string;
  endpoint: string;
  port: number;
  bucketsCount: number;
  buckets: RustFsBucket[];
}

export interface AiHealthQueryParams {
  probe?: boolean;
  strict?: boolean;
}

export interface AiGatewayInfo {
  name: string;
  uptime_ms: number;
  pm2_connected: boolean;
  bus_connected: boolean;
  sse_clients: number;
  ws_clients: number;
}

export interface AiWorkerSummary {
  total_workers: number;
  alive_workers: number;
  down_workers: number;
}

export interface AiWorkerItem {
  id: number;
  name: string;
  status: string;
  pid: number;
  restarts: number;
  uptime_ms: number;
  cpu: number;
  memory_mb: number;
  alive: boolean;
  http_alive: boolean;
  http_status: number;
  latency_ms: number;
}

export interface AiHealthResponse extends BaseHealthResponse {
  service: "ai-workers" | string;
  gatewayUrl: string;
  httpStatus: number;
  gateway: AiGatewayInfo;
  summary: AiWorkerSummary;
  workers: AiWorkerItem[];
  checked_at?: string;
}
