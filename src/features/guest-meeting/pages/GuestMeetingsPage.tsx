import { useState } from "react";
import {
  Users,
  UserPlus,
  RefreshCw,
  Search,
  AudioLines,
  Filter,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useMeetingInformation } from "@/features/meeting-information/hooks";
import { useTranslation } from "@/shared/i18n";
import {
  GuestMeetingTable,
  GuestMeetingFormModal,
  GuestMeetingDetailModal,
  GuestMeetingDeleteModal,
} from "../components";
import {
  useGuestMeetings,
  useDeleteGuestMeeting,
} from "../hooks";
import { useGuestMeetingStore } from "../store";
import type { GuestMeeting } from "../types";

export default function GuestMeetingsPage() {
  const { tr } = useTranslation();
  const filters = useGuestMeetingStore((s) => s.filters);
  const setFilters = useGuestMeetingStore((s) => s.setFilters);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<GuestMeeting | null>(null);
  const [detailGuest, setDetailGuest] = useState<GuestMeeting | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [deletingGuest, setDeletingGuest] = useState<GuestMeeting | null>(null);

  const { data: meetings = [] } = useMeetingInformation();
  const { data: guestResponse, isLoading, refetch, isFetching } =
    useGuestMeetings(filters);
  const deleteMutation = useDeleteGuestMeeting({
    onSuccess: () => {
      setDeletingGuest(null);
    },
  });

  const guests = guestResponse?.data || [];
  const meta = guestResponse?.meta;
  const embeddedCount = guests.filter(
    (g) => Boolean(g.embedding && g.embedding.trim().length > 2)
  ).length;

  const handleDelete = (guest: GuestMeeting) => {
    setDeletingGuest(guest);
  };

  return (
    <div className="w-full flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div className="flex items-center gap-2.5">
          <div className="size-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
            <Users className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              {tr("Khách mời cuộc họp", "Meeting Guests")}
            </h1>
            <p className="text-xs text-muted-foreground">
              {tr(
                "Quản lý danh sách khách mời ngoài hệ thống và mẫu giọng nói AI nhận diện theo từng cuộc họp.",
                "Manage external meeting guests and voice samples for AI speaker identification."
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 text-xs gap-1.5 rounded-xl"
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            <span>{tr("Làm mới", "Refresh")}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingGuest(null);
              setIsFormOpen(true);
            }}
            className="h-9 px-4 text-xs font-semibold gap-1.5 rounded-xl shadow-xs"
          >
            <UserPlus className="size-4" />
            <span>{tr("Thêm khách mời", "Add Guest")}</span>
          </Button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">
              {tr("Tổng số khách mời", "Total Guests")}
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {meta?.total ?? guests.length}
            </p>
          </div>
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Users className="size-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {tr("Đã trích xuất mẫu giọng nói", "Voice Embedding Ready")}
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {embeddedCount}
            </p>
          </div>
          <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <AudioLines className="size-5" />
          </div>
        </div>
      </div>

      {/* Search & Meeting Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-muted/40 border border-border text-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            value={filters.search || ""}
            onChange={(e) => setFilters({ search: e.target.value, page: 1 })}
            placeholder={tr(
              "Tìm theo tên, email hoặc ghi chú...",
              "Search by name, email, or note..."
            )}
            className="pl-8.5 h-8.5 text-xs bg-background rounded-xl"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="size-4 text-muted-foreground shrink-0" />
          <select
            value={filters.meetingInformationId || ""}
            onChange={(e) =>
              setFilters({
                meetingInformationId: e.target.value || undefined,
                page: 1,
              })
            }
            className="h-8.5 rounded-xl border border-input bg-background px-3 text-xs font-medium outline-none focus:border-primary max-w-xs"
          >
            <option value="">
              {tr("-- Tất cả cuộc họp --", "-- All meetings --")}
            </option>
            {meetings.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <GuestMeetingTable
        guests={guests}
        meta={meta}
        isLoading={isLoading}
        isDeleting={deleteMutation.isPending}
        onPageChange={(page) => setFilters({ page })}
        onViewDetail={(guest) => {
          setDetailGuest(guest);
          setIsDetailOpen(true);
        }}
        onEdit={(guest) => {
          setEditingGuest(guest);
          setIsFormOpen(true);
        }}
        onDelete={handleDelete}
      />

      {/* Modals */}
      <GuestMeetingFormModal
        open={isFormOpen}
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) setEditingGuest(null);
        }}
        guest={editingGuest}
        defaultMeetingInformationId={filters.meetingInformationId}
      />

      <GuestMeetingDetailModal
        guest={detailGuest}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        onEditClick={(guest) => {
          setEditingGuest(guest);
          setIsFormOpen(true);
        }}
        onDeleteClick={handleDelete}
      />

      <GuestMeetingDeleteModal
        guest={deletingGuest}
        open={Boolean(deletingGuest)}
        onOpenChange={(open) => {
          if (!open) setDeletingGuest(null);
        }}
        isDeleting={deleteMutation.isPending}
        onConfirm={(guest) => deleteMutation.mutate(guest.id)}
      />
    </div>
  );
}
