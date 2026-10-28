import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { TicketChatWindow } from "../components";
import { useTicketRoomDetail, useTicketSocket } from "../hooks";

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Khởi động global socket listener
  useTicketSocket();

  const { data: room, isLoading, refetch, isError } = useTicketRoomDetail(id);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] text-xs text-muted-foreground space-y-2">
        <div className="size-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <p>Đang tải thông tin phòng hỗ trợ...</p>
      </div>
    );
  }

  if (isError || !room) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] text-center p-8 space-y-3">
        <p className="text-sm font-bold text-destructive">
          Không tìm thấy phòng hỗ trợ hoặc bạn không có quyền truy cập
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(-1)}
          className="gap-1.5 text-xs"
        >
          <ArrowLeft className="size-3.5" />
          Quay lại
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] w-full overflow-hidden bg-background">
      <div className="flex items-center px-4 py-2 border-b border-border bg-card/60 backdrop-blur-xs">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="gap-1.5 text-xs font-semibold"
        >
          <ArrowLeft className="size-4" />
          Quay lại danh sách
        </Button>
      </div>
      <div className="flex-1 min-h-0">
        <TicketChatWindow room={room} onRefreshRoom={() => refetch()} />
      </div>
    </div>
  );
}
