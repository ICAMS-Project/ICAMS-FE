import { useState, useMemo } from "react";
import { Search, Plus, MessageSquare, Clock, Filter, ShieldCheck, Users } from "lucide-react";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { TicketStatusBadge } from "./TicketStatusBadge";
import { getTicketRecipientMeta } from "../utils";
import type { TicketRoom, TicketRoomStatus } from "../types";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/shared/i18n";

interface TicketRoomListProps {
  rooms: TicketRoom[];
  selectedRoomId?: string;
  onSelectRoom: (room: TicketRoom) => void;
  onCreateClick: () => void;
  canCreate?: boolean;
  isLoading?: boolean;
  statusFilter?: string;
  onStatusFilterChange?: (status?: string) => void;
}

const STATUS_FILTERS: { labelVi: string; labelEn: string; value?: TicketRoomStatus }[] = [
  { labelVi: "Tất cả", labelEn: "All", value: undefined },
  { labelVi: "Mới mở", labelEn: "Open", value: "open" },
  { labelVi: "Đang xử lý", labelEn: "In Progress", value: "in_progress" },
  { labelVi: "Đã đóng", labelEn: "Closed", value: "closed" },
];

export function TicketRoomList({
  rooms = [],
  selectedRoomId,
  onSelectRoom,
  onCreateClick,
  canCreate = true,
  isLoading = false,
  statusFilter,
  onStatusFilterChange,
}: TicketRoomListProps) {
  const { tr, isEnglish } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      // Search text match
      const matchSearch =
        !searchTerm.trim() ||
        room.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        room.id?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchSearch;
    });
  }, [rooms, searchTerm]);

  return (
    <div className="flex h-full w-full flex-col border-r border-border bg-card/60 backdrop-blur-xs select-none">
      {/* Header */}
      <div className="p-4 border-b border-border space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <MessageSquare className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">{tr("Hỗ trợ trực tuyến", "Online Support")}</h2>
              <p className="text-[10px] text-muted-foreground">
                {rooms.length} {tr("phòng hỗ trợ", "support rooms")}
              </p>
            </div>
          </div>
          {canCreate && (
            <Button
              size="sm"
              onClick={onCreateClick}
              className="h-8 gap-1.5 text-xs font-semibold"
            >
              <Plus className="size-3.5" />
              {tr("Tạo mới", "New")}
            </Button>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            placeholder={tr("Tìm theo tiêu đề, ID...", "Search by title, ID...")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-8 pl-8 text-xs bg-background/80"
          />
        </div>

        {/* Filter status pills */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          <Filter className="size-3 text-muted-foreground shrink-0 mr-1" />
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.value;
            return (
              <button
                key={f.labelEn}
                type="button"
                onClick={() => onStatusFilterChange?.(f.value)}
                className={cn(
                  "px-2 py-1 rounded-md text-[11px] font-medium shrink-0 transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {tr(f.labelVi, f.labelEn)}
              </button>
            );
          })}
        </div>
      </div>

      {/* List items */}
      <div className="flex-1 overflow-y-auto divide-y divide-border/60">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-xs text-muted-foreground space-y-2">
            <div className="size-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <p>{tr("Đang tải danh sách phòng hỗ trợ...", "Loading support rooms...")}</p>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-xs text-muted-foreground space-y-2">
            <MessageSquare className="size-8 text-muted-foreground/40" />
            <p className="font-medium text-foreground">{tr("Không tìm thấy phòng nào", "No rooms found")}</p>
            <p className="text-[11px]">
              {searchTerm
                ? tr("Thử thay đổi từ khóa tìm kiếm", "Try changing your search keyword")
                : tr("Nhấn nút 'Tạo mới' để bắt đầu gửi yêu cầu hỗ trợ.", "Click 'New' to start a support request.")}
            </p>
          </div>
        ) : (
          filteredRooms.map((room, index) => {
            const roomWrapper = room as unknown as {
              ticketRoom?: typeof room & { _id?: string };
              room?: typeof room & { _id?: string };
              _id?: string;
            };
            const targetRoom = roomWrapper?.ticketRoom || roomWrapper?.room || room;
            const roomId = targetRoom?.id || (targetRoom as { _id?: string })?._id || String(index);
            const isSelected = selectedRoomId === roomId;
            const formattedDate = targetRoom?.createdAt && !isNaN(new Date(targetRoom.createdAt).getTime())
              ? new Date(targetRoom.createdAt).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";

            return (
              <div
                key={roomId || index}
                onClick={() => onSelectRoom(targetRoom)}
                className={cn(
                  "group relative flex flex-col gap-1.5 p-3.5 text-left cursor-pointer transition-all duration-150",
                  isSelected
                    ? "bg-primary/10 border-l-4 border-l-primary"
                    : "hover:bg-muted/40 border-l-4 border-l-transparent"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3
                    className={cn(
                      "text-xs font-bold line-clamp-1 group-hover:text-primary transition-colors",
                      isSelected ? "text-primary" : "text-foreground"
                    )}
                  >
                    {targetRoom?.title || tr("Phòng hỗ trợ không tiêu đề", "Untitled support room")}
                  </h3>
                  <TicketStatusBadge
                    status={targetRoom?.status || "open"}
                    className="shrink-0 text-[10px] py-0 px-2"
                  />
                </div>

                {/* Subtitle / latest snippet */}
                <p className="text-[11px] text-muted-foreground line-clamp-2">
                  {room.lastMessage?.content ||
                    room.initialMessage ||
                    tr("Nhấn vào để tham gia trao đổi hỗ trợ...", "Click to join support chat...")}
                </p>

                {/* Footer of card */}
                <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 gap-2">
                  <span className="flex items-center gap-1 font-mono shrink-0">
                    <Clock className="size-3" />
                    {formattedDate}
                  </span>
                  {(() => {
                    const meta = getTicketRecipientMeta(targetRoom);
                    if (meta?.recipientMode === "workspace") {
                      return (
                        <span
                          className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 truncate max-w-[165px]"
                          title={`${meta.recipientName || tr("Thành viên", "Member")}${
                            meta.workspaceName ? ` (${meta.workspaceName})` : ""
                          }`}
                        >
                          <Users className="size-3 shrink-0" />
                          <span className="truncate">
                            {meta.recipientName || tr("Thành viên", "Member")}
                            {meta.workspaceName ? ` • ${meta.workspaceName}` : ""}
                          </span>
                        </span>
                      );
                    }
                    if (room.assignedAdmin || meta?.recipientName) {
                      return (
                        <span className="inline-flex items-center gap-1 font-semibold text-primary truncate max-w-[150px]">
                          <ShieldCheck className="size-3 shrink-0" />
                          <span className="truncate">
                            {(room.assignedAdmin as { fullName?: string } | undefined)?.fullName ||
                              meta?.recipientName ||
                              tr("Quản trị viên", "Admin")}
                          </span>
                        </span>
                      );
                    }
                    return (
                      <span className="inline-flex items-center gap-1 text-primary/80 font-medium">
                        <ShieldCheck className="size-3 shrink-0" />
                        <span>{tr("Quản trị viên", "Admin")}</span>
                      </span>
                    );
                  })()}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
