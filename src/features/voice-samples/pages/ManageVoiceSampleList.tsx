import { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Plus, Search, RefreshCw, SlidersHorizontal, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useVoiceSamples, useMyVoiceProfiles } from "../hooks/useVoiceSamples";
import { VoiceSampleTable } from "../components/VoiceSampleTable";
import type { VoiceSample } from "../types";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { ErrorState } from "@/shared/components/common/ErrorState";
import { useTranslation } from "@/shared/i18n";
import { useAuthStore } from "@/features/auth/store";
import { useGetMeQuery } from "@/features/auth/hooks";
import { isCustomer, hasAdminAccess } from "@/shared/utils/role";

import { VoiceSampleDetailModal } from "../components/VoiceSampleDetailModal";
import { isDeletedVoiceSampleStatus } from "../utils/status";

export default function ManageVoiceSampleList() {
  const { t, tr } = useTranslation();
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  const uploadLink = isAdmin ? "/admin/voice-models/upload" : "/voice-samples/upload";

  const { data: meUser, isLoading: isLoadingMe } = useGetMeQuery();
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = meUser || storeUser;
  const storeRole = useAuthStore((state) => state.role);
  const userRole = currentUser?.role || storeRole;

  // Kiểm tra quyền hạn: System Admin tại trang /admin xem tất cả, giao diện Customer chỉ xem profile đang hoạt động của bản thân
  const isSystemAdminUser = hasAdminAccess(userRole, currentUser?.roles);
  const isCustomerUser = !isAdmin || isCustomer(userRole) || !isSystemAdminUser;

  const [selectedSampleId, setSelectedSampleId] = useState<string | number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [usageFilter, setUsageFilter] = useState<"ALL" | "IN_USE" | "NOT_IN_USE">("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const hasActiveFilter =
    Boolean(searchTerm.trim()) || statusFilter !== "ALL" || usageFilter !== "ALL";

  // Lấy Profile từ cả hai nguồn: GET /profiles/my-profile (chứa voiceProfiles của Customer) và GET /profiles
  const {
    data: myProfiles,
    isLoading: isLoadingMy,
    error: errorMy,
    refetch: refetchMy,
    isFetching: isFetchingMy,
  } = useMyVoiceProfiles();
  const {
    data: allSamples,
    isLoading: isLoadingAll,
    error: errorAll,
    refetch: refetchAll,
    isFetching: isFetchingAll,
  } = useVoiceSamples(
    isAdmin && !hasActiveFilter ? { page: currentPage, limit: pageSize } : undefined
  );

  const isRefreshing = isFetchingMy || isFetchingAll;
  const handleRefresh = () => {
    refetchMy();
    refetchAll();
  };

  // Hợp nhất dữ liệu để hiển thị đầy đủ tất cả hồ sơ: hồ sơ cũ, hồ sơ mới tạo và hồ sơ đã xóa
  const combinedSamples = useMemo(() => {
    const map = new Map<string, VoiceSample>();

    // 1. Nạp tất cả từ allSamples (GET /profiles)
    (allSamples || []).forEach((sample) => {
      if (sample && sample.id !== undefined && sample.id !== null) {
        map.set(String(sample.id), sample);
      }
    });

    // 2. Nạp/bổ sung từ myProfiles (GET /profiles/my-profile) - nguồn dữ liệu chuẩn xác của người dùng
    (myProfiles || []).forEach((sample) => {
      if (sample && sample.id !== undefined && sample.id !== null) {
        const idKey = String(sample.id);
        const existing = map.get(idKey);
        map.set(idKey, { ...existing, ...sample });
      }
    });

    return Array.from(map.values());
  }, [allSamples, myProfiles]);

  const samples = isAdmin ? allSamples : combinedSamples;
  const isLoading = isAdmin ? isLoadingAll : (isLoadingMy && isLoadingAll);
  const error = isAdmin ? errorAll : (errorMy && errorAll);

  const isPageLoading = isLoading || (isLoadingMe && !currentUser);

  const userOwnedSamples = useMemo(() => {
    if (!samples) return [];

    // Với Customer chỉ hiển thị các mẫu giọng chưa bị xóa; với Admin giữ nguyên đủ bản ghi theo trang từ server
    let result = isCustomerUser
      ? samples.filter((s) => !isDeletedVoiceSampleStatus(s.sampleStatus))
      : [...samples];

    // Đối với giao diện Customer (hoặc tài khoản không phải Admin):
    // Lọc profile thuộc về chính người dùng hiện tại
    if (isCustomerUser && currentUser) {
      const currentUserId = currentUser.id ? String(currentUser.id).trim() : "";
      const currentUserEmail = (currentUser.email || "").trim().toLowerCase();
      const currentUserFullName = (currentUser.fullName || "").trim().toLowerCase();
      const myProfileIds = new Set((myProfiles || []).map((p) => String(p.id)));

      result = result.filter((s) => {
        // Bất kỳ profile nào từ my-profile chắc chắn thuộc về currentUser
        if (myProfileIds.has(String(s.id))) return true;
        const sampleUserId = s.userId ? String(s.userId).trim() : "";
        const sampleObjUserId = s.user?.id ? String(s.user.id).trim() : "";
        const sampleSpeakerId = s.speakerId ? String(s.speakerId).trim() : "";
        const sampleSpeakerObjId = s.speaker?.id ? String(s.speaker.id).trim() : "";

        // So khớp ID người dùng (userId, user.id, speakerId, speaker.id)
        if (currentUserId) {
          if (
            (sampleUserId && sampleUserId === currentUserId) ||
            (sampleObjUserId && sampleObjUserId === currentUserId) ||
            (sampleSpeakerId && sampleSpeakerId === currentUserId) ||
            (sampleSpeakerObjId && sampleSpeakerObjId === currentUserId)
          ) {
            return true;
          }
        }

        // So khớp Email người dùng
        const sampleEmail = (s.user?.email || s.speaker?.email || "").trim().toLowerCase();
        if (currentUserEmail && sampleEmail) {
          if (sampleEmail === currentUserEmail) {
            return true;
          }
          // Nếu mẫu giọng nói đã có email rõ ràng nhưng khác email người dùng hiện tại thì không khớp
          return false;
        }

        // So khớp người tải lên (storageObject.uploadedBy)
        if (s.storageObject?.uploadedBy) {
          const uploadedBy = String(s.storageObject.uploadedBy).trim();
          if (
            (currentUserId && uploadedBy === currentUserId) ||
            (currentUserEmail && uploadedBy.toLowerCase() === currentUserEmail)
          ) {
            return true;
          }
        }

        // So khớp danh sách profiles của currentUser nếu có
        if (
          Array.isArray(currentUser.profiles) &&
          currentUser.profiles.some((p: unknown) =>
            typeof p === "object" && p ? String((p as { id?: unknown }).id) === String(s.id) : String(p) === String(s.id)
          )
        ) {
          return true;
        }

        // So khớp dự phòng theo Họ và tên chỉ khi mẫu chưa gắn với userId/email khác
        const hasDifferentUserId =
          Boolean(currentUserId) &&
          Boolean(sampleUserId || sampleObjUserId) &&
          sampleUserId !== currentUserId &&
          sampleObjUserId !== currentUserId;

        if (!hasDifferentUserId && currentUserFullName) {
          const sampleName = (s.user?.fullName || s.speaker?.fullName || "").trim().toLowerCase();
          if (sampleName && sampleName === currentUserFullName) {
            return true;
          }
        }

        return false;
      });
    }

    return result;
  }, [samples, isCustomerUser, currentUser, myProfiles]);

  const filteredSamples = useMemo(() => {
    let result = [...userOwnedSamples];

    // Status filter
    if (statusFilter !== "ALL") {
      result = result.filter(
        (s) => s.sampleStatus?.toUpperCase() === statusFilter.toUpperCase()
      );
    }

    // Usage filter (In use / Not in use)
    if (usageFilter === "IN_USE") {
      result = result.filter(
        (s) => Boolean(s.isDefault) && !isDeletedVoiceSampleStatus(s.sampleStatus)
      );
    } else if (usageFilter === "NOT_IN_USE") {
      result = result.filter(
        (s) => !s.isDefault || isDeletedVoiceSampleStatus(s.sampleStatus)
      );
    }

    // Search term filter (user or file name only, no email)
    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      result = result.filter((s) => {
        const name = (s.user?.fullName || s.speaker?.fullName || "").toLowerCase();
        const fileName = (s.storageObject?.originalFileName || "").toLowerCase();
        return name.includes(term) || fileName.includes(term);
      });
    }

    // Sort
    result.sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return sortOrder === "newest" ? timeB - timeA : timeA - timeB;
    });

    return result;
  }, [userOwnedSamples, statusFilter, usageFilter, searchTerm, sortOrder]);

  const rawMeta = isAdmin && !hasActiveFilter ? allSamples?.meta : undefined;
  const totalItems = rawMeta?.total ?? filteredSamples.length;
  const totalPages =
    rawMeta?.totalPages ?? Math.max(1, Math.ceil(filteredSamples.length / pageSize));
  const hasPrevPage = Boolean(rawMeta?.hasPrevPage ?? currentPage > 1);
  const hasNextPage = Boolean(rawMeta?.hasNextPage ?? currentPage < totalPages);
  const paginatedSamples =
    isAdmin && !hasActiveFilter
      ? filteredSamples
      : filteredSamples.slice(
          (currentPage - 1) * pageSize,
          currentPage * pageSize
        );

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t("voiceProfiles.title")}
            </h1>
            {!isPageLoading && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                {totalItems} {tr("hồ sơ", "profiles")}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {isCustomerUser ? t("voiceProfiles.customerSubtitle") : t("voiceProfiles.subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="text-xs h-9 gap-1.5"
            title={tr("Làm mới danh sách", "Refresh list")}
          >
            <RefreshCw
              className={`size-3.5 ${isRefreshing ? "animate-spin text-primary" : "text-muted-foreground"}`}
            />
            <span className="hidden sm:inline">{tr("Làm mới", "Refresh")}</span>
          </Button>
          {!isAdmin && !isSystemAdminUser && (
            <Button asChild size="sm" className="h-9 text-xs gap-1.5 shadow-sm">
              <Link to={uploadLink}>
                <Plus className="size-3.5" />
                {t("voiceProfiles.uploadNew")}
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
            placeholder={tr(
              "Tìm theo tên người dùng hoặc tên tệp...",
              "Search by user or file name..."
            )}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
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
            <option value="ALL">{t("common.allStatuses")}</option>
            <option value="COMPLETED">{t("common.completed")}</option>
            <option value="PENDING">{t("common.pending")}</option>
            {isAdmin && (
              <option value="DELETED">{tr("Đã xóa", "Deleted")}</option>
            )}
          </select>

          {(isAdmin || isSystemAdminUser) && (
            <select
              value={usageFilter}
              onChange={(e) => {
                setUsageFilter(e.target.value as "ALL" | "IN_USE" | "NOT_IN_USE");
                setCurrentPage(1);
              }}
              className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
            >
              <option value="ALL">{tr("Tất cả trạng thái sử dụng", "All usage statuses")}</option>
              <option value="IN_USE">{tr("Đang sử dụng", "In use")}</option>
              <option value="NOT_IN_USE">{tr("Không sử dụng", "Not in use")}</option>
            </select>
          )}

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
            className="h-9 rounded-xl border border-input bg-card px-3 text-xs outline-none focus:border-primary"
          >
            <option value="newest">{t("common.newest")}</option>
            <option value="oldest">{t("common.oldest")}</option>
          </select>

          {(searchTerm || statusFilter !== "ALL" || usageFilter !== "ALL" || sortOrder !== "newest") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
                setUsageFilter("ALL");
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
      {isPageLoading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-sm">
          <LoadingSpinner />
          <p className="mt-3 text-xs text-muted-foreground">
            {tr("Đang tải danh sách hồ sơ giọng nói...", "Loading voice profiles...")}
          </p>
        </div>
      ) : error ? (
        <ErrorState
          title={t("voiceProfiles.loadError")}
          description={t("voiceProfiles.loadErrorDesc")}
        />
      ) : !samples || samples.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
          <EmptyState
            title={isCustomerUser ? t("voiceProfiles.customerEmptyTitle") : t("voiceProfiles.emptyTitle")}
            description={isCustomerUser ? t("voiceProfiles.customerEmptyDesc") : t("voiceProfiles.emptyDesc")}
          />
        </div>
      ) : filteredSamples.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center shadow-sm">
          {searchTerm.trim() || statusFilter !== "ALL" || usageFilter !== "ALL" ? (
            <p className="text-sm text-muted-foreground">{t("common.noResultsFound")}</p>
          ) : (
            <div className="mx-auto max-w-md space-y-3">
              <p className="text-base font-semibold text-foreground">
                {isCustomerUser ? t("voiceProfiles.customerEmptyTitle") : t("voiceProfiles.emptyTitle")}
              </p>
              <p className="text-sm text-muted-foreground">
                {isCustomerUser ? t("voiceProfiles.customerEmptyDesc") : t("voiceProfiles.emptyDesc")}
              </p>
              {!isAdmin && !isSystemAdminUser && (
                <div className="pt-2">
                  <Button asChild size="sm">
                    <Link to={uploadLink}>
                      <Plus className="mr-1.5 h-4 w-4" />
                      {t("voiceProfiles.uploadNew")}
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <VoiceSampleTable
              samples={paginatedSamples}
              onRowClick={(id) => setSelectedSampleId(id)}
              isAdminView={isAdmin || isSystemAdminUser}
            />
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <div>
              {t("common.showing")}{" "}
              <strong className="text-foreground">
                {totalItems > 0 ? (currentPage - 1) * pageSize + 1 : 0}–
                {Math.min(currentPage * pageSize, totalItems)}
              </strong>{" "}
              {t("common.of")}{" "}
              <strong className="text-foreground">{totalItems}</strong>{" "}
              {t("common.results")}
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
                  {currentPage} / {totalPages}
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
                  <option value={10}>10 / {t("common.rowsPerPage")}</option>
                  <option value={20}>20 / {t("common.rowsPerPage")}</option>
                  <option value={50}>50 / {t("common.rowsPerPage")}</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedSampleId && (
        <VoiceSampleDetailModal
          id={selectedSampleId}
          onClose={() => setSelectedSampleId(null)}
          isAdminView={isAdmin || isSystemAdminUser}
          activeSampleCount={isCustomerUser ? userOwnedSamples.length : undefined}
        />
      )}
    </div>
  );
}

