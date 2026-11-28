import { useState, useMemo, useCallback } from "react";
import { MessageSquareText, Shield, ArrowLeft } from "lucide-react";
import {
  TicketRoomList,
  TicketChatWindow,
  CreateTicketModal,
} from "../components";
import { useTicketRooms, useTicketSocket } from "../hooks";
import type { TicketRoom } from "../types";
import { useAuthStore } from "@/features/auth/store";
import { isSystemAdmin } from "@/shared/utils/role";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";

export default function TicketRoomsPage() {
  const { tr } = useTranslation();
  const { user, role } = useAuthStore();
  const isAdmin = isSystemAdmin(user?.role || role);

  // Khởi động global socket listener
  useTicketSocket();

  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);

  const {
    data: rooms = [],
    isLoading,
    refetch,
  } = useTicketRooms(statusFilter);

  // Tự động chọn phòng mà không cần useEffect gây re-render loop
  const selectedRoom = useMemo(() => {
    if (!rooms || rooms.length === 0) return null;
    if (selectedRoomId) {
      const found = rooms.find((r) => r.id === selectedRoomId);
      if (found) return found;
    }
    return rooms[0];
  }, [rooms, selectedRoomId]);

  const handleSelectRoom = useCallback((room: TicketRoom) => {
    const normalized = (room as unknown as { ticketRoom?: TicketRoom })?.ticketRoom || room;
    if (normalized?.id) {
      setSelectedRoomId(normalized.id);
    }
    setShowMobileChat(true);
  }, []);

  const handleCreatedRoom = useCallback((room: TicketRoom | { ticketRoom?: TicketRoom }) => {
    const normalized = (room as { ticketRoom?: TicketRoom })?.ticketRoom || (room as TicketRoom);
    if (normalized?.id) {
      setSelectedRoomId(normalized.id);
    }
    refetch();
    setShowMobileChat(true);
  }, [refetch]);

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full overflow-hidden bg-background">
      {/* Cột danh sách Ticket (Bên trái) */}
      <div
        className={`w-full md:w-[340px] lg:w-[380px] shrink-0 h-full ${
          showMobileChat ? "hidden md:block" : "block"
        }`}
      >
        <TicketRoomList
          rooms={rooms}
          selectedRoomId={selectedRoom?.id}
          onSelectRoom={handleSelectRoom}
          onCreateClick={() => setIsCreateModalOpen(true)}
          canCreate={!isAdmin}
          isLoading={isLoading}
          statusFilter={statusFilter}
          onStatusFilterChange={(st) => setStatusFilter(st)}
        />
      </div>

      {/* Cột nội dung Chat (Bên phải) */}
      <div
        className={`flex-1 h-full min-w-0 ${
          showMobileChat ? "block" : "hidden md:block"
        }`}
      >
        {selectedRoom ? (
          <div className="flex flex-col h-full w-full">
            {/* Mobile Back Button */}
            <div className="md:hidden flex items-center px-4 py-2 border-b border-border bg-card">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMobileChat(false)}
                className="gap-1.5 text-xs font-semibold"
              >
                <ArrowLeft className="size-4" />
                {tr("Danh sách phòng", "Room List")}
              </Button>
            </div>

            <div className="flex-1 min-h-0">
              <TicketChatWindow
                room={selectedRoom}
                onRefreshRoom={handleRefresh}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8 select-none">
            <div className="relative flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4 shadow-sm">
              <MessageSquareText className="size-8" />
              {isAdmin && (
                <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Shield className="size-3" />
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-foreground">
              {isAdmin
                ? tr("Trung tâm Hỗ trợ & Tiếp nhận Yêu cầu", "Support & Ticket Center")
                : tr("Hộp thư Hỗ trợ Trực tuyến", "Online Support Inbox")}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground max-w-sm">
              {isAdmin
                ? tr(
                    "Chọn một phòng hỗ trợ từ danh sách bên trái để trao đổi trực tiếp và phân công xử lý cho khách hàng.",
                    "Select a support room from the left panel to chat directly and assign a handler for the customer."
                  )
                : tr(
                    "Chọn một phòng hỗ trợ hoặc nhấn nút 'Tạo mới' để bắt đầu trao đổi với bộ phận kỹ thuật.",
                    "Select a support room or click 'New' to start a conversation with technical support."
                  )}
            </p>
            {!isAdmin && (
              <Button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-6 gap-2 text-xs font-semibold"
              >
                <MessageSquareText className="size-4" />
                {tr("Mở phòng hỗ trợ mới", "Open New Support Room")}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Modal tạo ticket mới */}
      {!isAdmin && (
        <CreateTicketModal
          open={isCreateModalOpen}
          onOpenChange={setIsCreateModalOpen}
          onSuccess={handleCreatedRoom}
        />
      )}
    </div>
  );
}
