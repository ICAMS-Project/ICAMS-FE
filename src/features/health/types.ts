export type HealthStatus = "ok" | "error" | string;

export interface BaseHealthResponse {
  service: string;
  status: HealthStatus;
  alive: boolean;
  latencyMs: number;
  message: string;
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
