import {
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  UserX,
  ChevronLeft,
  ChevronRight,
  Mail,
  Calendar,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { GuestMeetingStatusBadge } from "./GuestMeetingStatusBadge";
import { getGuestAudioUrl } from "../services";
import { useTranslation } from "@/shared/i18n";
import type {
  GuestMeeting,
  GuestMeetingPaginationMeta,
} from "../types";

export interface GuestMeetingTableProps {
  guests: GuestMeeting[];
  meta?: GuestMeetingPaginationMeta;
  isLoading?: boolean;
  isDeleting?: boolean;
  onPageChange?: (page: number) => void;
  onViewDetail: (guest: GuestMeeting) => void;
  onEdit: (guest: GuestMeeting) => void;
  onDelete: (guest: GuestMeeting) => void;
}

export function GuestMeetingTable({
  guests,
  meta,
  isLoading = false,
  isDeleting = false,
  onPageChange,
  onViewDetail,
  onEdit,
  onDelete,
}: GuestMeetingTableProps) {
  const { tr, isEnglish } = useTranslation();

  const currentPage = meta?.page ?? 1;
  const totalPages = meta?.totalPages ?? 1;
  const totalItems = meta?.total ?? guests.length;
  const pageSize = meta?.limit ?? 20;

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              <th className="py-3 px-4">{tr("Khách mời", "Guest")}</th>
              <th className="py-3 px-4">{tr("Thông tin cuộc họp", "Meeting Information")}</th>
              <th className="py-3 px-4">{tr("Ghi chú", "Note")}</th>
              <th className="py-3 px-4">{tr("Giọng nói", "Voice")}</th>
              <th className="py-3 px-4">{tr("Ngày tạo", "Created Date")}</th>
              <th className="py-3 px-4 text-right">{tr("Thao tác", "Actions")}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border/60">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-muted-foreground">
                  <div className="flex items-center justify-center gap-2">
                    <RefreshCw className="size-4 animate-spin text-primary" />
                    <span>{tr("Đang tải danh sách khách mời...", "Loading meeting guests...")}</span>
                  </div>
                </td>
              </tr>
            ) : guests.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-muted-foreground">
                  <div className="max-w-xs mx-auto space-y-2">
                    <div className="size-10 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground">
                      <UserX className="size-5" />
                    </div>
                    <p className="font-semibold text-foreground text-sm">
                      {tr("Chưa có khách mời nào", "No meeting guests yet")}
                    </p>
                    <p className="text-[11px]">
                      {tr(
                        "Thêm khách mời mới kèm mẫu giọng nói để hệ thống nhận diện trong cuộc họp.",
                        "Add a new guest with an optional voice sample for speaker identification."
                      )}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              guests.map((guest) => {
                const dateStr = guest.createdAt
                  ? new Date(guest.createdAt).toLocaleDateString(
                      isEnglish ? "en-GB" : "vi-VN"
                    )
                  : "-";

                return (
                  <tr
                    key={guest.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-3 px-4 align-top">
                      <p className="font-semibold text-foreground">{guest.name}</p>
                      {guest.email && (
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Mail className="size-3 shrink-0" />
                          <span className="truncate max-w-[180px]">{guest.email}</span>
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-4 align-top max-w-[220px]">
                      <div className="flex items-center gap-1.5 text-foreground font-medium">
                        <Calendar className="size-3.5 text-primary shrink-0" />
                        <span className="truncate">
                          {guest.meetingInformation?.title ||
                            `${tr("Cuộc họp ID:", "Meeting ID:")} ${guest.meetingInformationId.slice(0, 8)}...`}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 align-top max-w-[260px]">
                      <p className="text-foreground line-clamp-2">
                        {guest.note || (
                          <span className="italic text-muted-foreground">
                            {tr("(Không có ghi chú)", "(No note)")}
                          </span>
                        )}
                      </p>
                    </td>

                    <td className="py-3 px-4 align-top">
                      <GuestMeetingStatusBadge
                        embedding={guest.embedding}
                        audioUrl={getGuestAudioUrl(guest)}
                      />
                    </td>

                    <td className="py-3 px-4 align-top font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                      {dateStr}
                    </td>

                    <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onViewDetail(guest)}
                          className="size-7 text-muted-foreground hover:text-foreground"
                          title={tr("Xem chi tiết", "View details")}
                        >
                          <Eye className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(guest)}
                          className="size-7 text-muted-foreground hover:text-foreground"
                          title={tr("Chỉnh sửa", "Edit")}
                        >
                          <Edit className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isDeleting}
                          onClick={() => onDelete(guest)}
                          className="size-7 text-destructive hover:bg-destructive/10"
                          title={tr("Xóa khách mời", "Delete guest")}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalItems > 0 && (
        <div className="px-4 py-3 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <div>
            {tr("Hiển thị", "Showing")}{" "}
            <strong className="text-foreground">
              {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, totalItems)}
            </strong>{" "}
            {tr("trong số", "of")}{" "}
            <strong className="text-foreground">{totalItems}</strong>{" "}
            {tr("khách mời", "guests")}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              className="size-7 rounded-lg"
              disabled={currentPage <= 1}
              onClick={() => onPageChange?.(Math.max(1, currentPage - 1))}
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <span className="px-2 text-xs font-semibold text-foreground">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-7 rounded-lg"
              disabled={currentPage >= totalPages}
              onClick={() =>
                onPageChange?.(Math.min(totalPages, currentPage + 1))
              }
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
