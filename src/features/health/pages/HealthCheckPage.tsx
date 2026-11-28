import { Database, Server, HardDrive, RefreshCw, Cpu } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { useTranslation } from "@/shared/i18n";
import { useSystemHealth } from "../hooks";
import { HealthServiceCard } from "../components";

export default function HealthCheckPage() {
  const { tr } = useTranslation();
  const { dbQuery, rabbitMqQuery, rustFsQuery, aiQuery, isFetching, refetchAll } =
    useSystemHealth();

  const db = dbQuery.data;
  const rabbitMq = rabbitMqQuery.data;
  const rustFs = rustFsQuery.data;
  const ai = aiQuery.data;

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {tr("Kiểm tra trạng thái hệ thống", "System Health Check")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Theo dõi kết nối PostgreSQL, RabbitMQ và RustFS S3 Storage.",
              "Monitor PostgreSQL, RabbitMQ, and RustFS S3 Storage connectivity."
            )}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={refetchAll}
          disabled={isFetching}
          className="h-9 text-xs gap-1.5 rounded-xl w-fit"
        >
          <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`} />
          <span>{tr("Kiểm tra tất cả", "Check All")}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* PostgreSQL */}
        <HealthServiceCard
          title="PostgreSQL"
          subtitle={db ? `${db.host}:${db.port} • ${db.database}` : "GET /health/db"}
          icon={<Database className="size-5" />}
          data={db}
          isLoading={dbQuery.isLoading}
          isFetching={dbQuery.isFetching}
          isError={dbQuery.isError}
          onRefresh={() => void dbQuery.refetch()}
        >
          {db && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-muted/30 border border-border/60 p-2.5">
                <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Database
                </p>
                <p className="font-mono font-semibold text-foreground mt-0.5">
                  {db.database}
                </p>
              </div>
              <div className="rounded-xl bg-muted/30 border border-border/60 p-2.5">
                <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Host / Port
                </p>
                <p className="font-mono font-semibold text-foreground mt-0.5 truncate">
                  {db.host}:{db.port}
                </p>
              </div>
            </div>
          )}
        </HealthServiceCard>

        {/* RabbitMQ */}
        <HealthServiceCard
          title="RabbitMQ"
          subtitle={rabbitMq ? `${rabbitMq.host}:${rabbitMq.port}` : "GET /health/rabbitmq"}
          icon={<Server className="size-5" />}
          data={rabbitMq}
          isLoading={rabbitMqQuery.isLoading}
          isFetching={rabbitMqQuery.isFetching}
          isError={rabbitMqQuery.isError}
          onRefresh={() => void rabbitMqQuery.refetch()}
        >
          {rabbitMq?.queues && (
            <div className="space-y-1.5">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                {tr("Hàng đợi (Queues)", "Queues")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(rabbitMq.queues).map(([key, queueName]) => (
                  <Badge
                    key={key}
                    variant="secondary"
                    className="text-[10px] font-mono px-2 py-0.5"
                  >
                    {key}: {queueName}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </HealthServiceCard>

        {/* RustFS S3 */}
        <HealthServiceCard
          title="RustFS S3"
          subtitle={
            rustFs
              ? `${rustFs.endpoint}:${rustFs.port} • ${rustFs.bucketsCount} buckets`
              : "GET /health/rustfs"
          }
          icon={<HardDrive className="size-5" />}
          data={rustFs}
          isLoading={rustFsQuery.isLoading}
          isFetching={rustFsQuery.isFetching}
          isError={rustFsQuery.isError}
          onRefresh={() => void rustFsQuery.refetch()}
        >
          {rustFs?.buckets && rustFs.buckets.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                Buckets ({rustFs.bucketsCount})
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {rustFs.buckets.map((bucket) => (
                  <Badge
                    key={bucket.name}
                    variant="outline"
                    className="text-[10px] font-mono px-2 py-0.5"
                  >
                    {bucket.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </HealthServiceCard>

        {/* AI Workers & Gateway */}
        <HealthServiceCard
          title="AI Workers & Gateway"
          subtitle={
            ai
              ? `${ai.gateway?.name || "wk-log-gateway"} • ${ai.summary?.alive_workers ?? 0}/${ai.summary?.total_workers ?? 0} workers`
              : "GET /health/ai"
          }
          icon={<Cpu className="size-5" />}
          data={ai}
          isLoading={aiQuery.isLoading}
          isFetching={aiQuery.isFetching}
          isError={aiQuery.isError}
          onRefresh={() => void aiQuery.refetch()}
        >
          {ai?.workers && ai.workers.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                AI Workers ({ai.summary?.alive_workers ?? 0}/{ai.summary?.total_workers ?? ai.workers.length})
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {ai.workers.map((worker) => (
                  <Badge
                    key={worker.id}
                    variant={worker.alive ? "secondary" : "destructive"}
                    className="text-[10px] font-mono px-2 py-0.5"
                  >
                    {worker.name} ({worker.latency_ms}ms)
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </HealthServiceCard>
      </div>
    </div>
  );
}
