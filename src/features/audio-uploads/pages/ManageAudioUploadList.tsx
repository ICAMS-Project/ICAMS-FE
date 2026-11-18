import { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Plus, RefreshCw, Search, SlidersHorizontal, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useAudioUploads } from "../hooks/useAudioUploads";
import { AudioUploadTable } from "../components/AudioUploadTable";
import { MeetingAudioInfoModal } from "../components/MeetingAudioInfoModal";
import type { AudioUpload } from "../types";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { useGetMeQuery } from "@/features/auth/hooks";
import { hasAdminAccess } from "@/shared/utils/role";

export default function ManageAudioUploadList() {
  const { tr } = useTranslation();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
  const { data: meUser } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const storeRole = useAuthStore((state) => state.role);
  const currentUser = meUser || storeUser;
  const isAdminUser =
    isAdminRoute || hasAdminAccess(currentUser?.role || storeRole, currentUser?.roles);

  const [selectedUpload, setSelectedUpload] = useState<AudioUpload | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: uploads, isLoading, error, refetch, isFetching } = useAudioUploads({
    page: currentPage,
    limit: pageSize,
  });

  const filteredUploads = useMemo(() => {
    const list = Array.isArray(uploads) ? uploads : [];
    const query = searchTerm.trim().toLowerCase();

    return list
      .filter((item) => {
        if (statusFilter !== "ALL") {
          const itemStatus = (item.processingStatus || "").toUpperCase();
          if (itemStatus !== statusFilter) return false;
        }
        if (query) {
          const fileName = (item.storageObject?.originalFileName || "").toLowerCase();
          const mimeType = (item.storageObject?.mimeType || "").toLowerCase();
          return fileName.includes(query) || mimeType.includes(query);
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.uploadedAt || 0).getTime();
        const timeB = new Date(b.uploadedAt || 0).getTime();
        return sortOrder === "newest" ? timeB - timeA : timeA - timeB;
      });
  }, [uploads, searchTerm, statusFilter, sortOrder]);

  const rawMeta = uploads?.meta;
  const totalItems = rawMeta?.total ?? filteredUploads.length;
  const totalPages =
    rawMeta?.totalPages ?? Math.max(1, Math.ceil(filteredUploads.length / pageSize));
  const safePage = rawMeta?.page ?? Math.min(currentPage, totalPages);
  const hasPrevPage = Boolean(rawMeta?.hasPrevPage ?? safePage > 1);
  const hasNextPage = Boolean(rawMeta?.hasNextPage ?? safePage < totalPages);
  const paginatedUploads = useMemo(() => {
    if (rawMeta) return filteredUploads;
    const start = (safePage - 1) * pageSize;
    return filteredUploads.slice(start, start + pageSize);
  }, [rawMeta, filteredUploads, safePage, pageSize]);

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {tr("Âm thanh cuộc họp", "Meeting Audio")}
            </h1>
            {!isLoading && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                {totalItems} {tr("bản ghi", "recordings")}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Quản lý các tệp âm thanh và video được tải lên từ các cuộc họp.",
              "Manage audio and video files recorded from meetings."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="text-xs h-9 gap-1.5"
            title={tr("Làm mới danh sách", "Refresh list")}
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? "animate-spin text-primary" : "text-muted-foreground"}`}
            />
            <span className="hidden sm:inline">{tr("Làm mới", "Refresh")}</span>
          </Button>
          {!isAdminUser && (
            <Button asChild size="sm" className="h-9 text-xs gap-1.5 shadow-sm">
              <Link to="/audio-uploads/upload">
                <Plus className="size-3.5" />
                {tr("Tải lên bản ghi", "Upload Recording")}
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={tr("Tìm kiếm theo tên tệp âm thanh...", "Search by audio file name...")}
            className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-8 text-xs outline-none focus:border-primary focus:bg-background focus:ring-1 focus:ring-ring"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={tr("Xóa tìm kiếm", "Clear search")}
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <SlidersHorizontal className="size-3.5" />
            <span>{tr("Bộ lọc:", "Filter:")}</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
          >
            <option value="ALL">{tr("Tất cả trạng thái", "All Statuses")}</option>
            <option value="COMPLETED">{tr("Hoàn tất", "Completed")}</option>
            <option value="PROCESSING">{tr("Đang xử lý", "Processing")}</option>
            <option value="PENDING">{tr("Chờ xử lý", "Pending")}</option>
            <option value="FAILED">{tr("Thất bại", "Failed")}</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
          >
            <option value="newest">{tr("Mới nhất", "Newest")}</option>
            <option value="oldest">{tr("Cũ nhất", "Oldest")}</option>
          </select>

          {(searchTerm || statusFilter !== "ALL" || sortOrder !== "newest") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
                setSortOrder("newest");
                setCurrentPage(1);
              }}
              className="text-xs h-9 text-muted-foreground hover:text-foreground"
            >
              {tr("Đặt lại", "Reset")}
            </Button>
          )}
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-sm">
          <LoadingSpinner />
          <p className="mt-3 text-xs text-muted-foreground">
            {tr("Đang tải danh sách âm thanh cuộc họp...", "Loading meeting audio files...")}
          </p>
        </div>
      ) : error ? (
        <ErrorState
          message={tr(
            "Không thể tải danh sách bản ghi. Vui lòng thử lại sau.",
            "Failed to load recordings. Please try again later."
          )}
        />
      ) : !uploads || uploads.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
          <EmptyState
            title={tr("Chưa có bản ghi nào", "No recordings yet")}
            description={tr(
              "Chưa có file ghi âm hay video cuộc họp nào. Hãy tải lên một bản ghi mới.",
              "There are no meeting audio or video files yet. Upload a new recording."
            )}
          />
        </div>
      ) : filteredUploads.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center text-sm text-muted-foreground shadow-sm">
          {tr("Không tìm thấy tệp âm thanh phù hợp.", "No matching audio files found.")}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <AudioUploadTable
            uploads={paginatedUploads}
            onRowClick={(upload) => setSelectedUpload(upload)}
          />

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <div>
              {tr("Hiển thị", "Showing")}{" "}
              <strong className="text-foreground">
                {totalItems > 0 ? (safePage - 1) * pageSize + 1 : 0}–
                {Math.min(safePage * pageSize, totalItems)}
              </strong>{" "}
              {tr("trong số", "of")}{" "}
              <strong className="text-foreground">{totalItems}</strong>{" "}
              {tr("bản ghi", "recordings")}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  disabled={!hasPrevPage}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <span className="px-2 text-xs font-semibold text-foreground">
                  {safePage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7 rounded-lg"
                  disabled={!hasNextPage}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>

              <div className="hidden sm:flex items-center gap-2">
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs outline-none focus:border-primary"
                >
                  <option value={10}>10 / {tr("trang", "page")}</option>
                  <option value={20}>20 / {tr("trang", "page")}</option>
                  <option value={50}>50 / {tr("trang", "page")}</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      <MeetingAudioInfoModal
        upload={selectedUpload}
        onClose={() => setSelectedUpload(null)}
      />
    </div>
  );
}
