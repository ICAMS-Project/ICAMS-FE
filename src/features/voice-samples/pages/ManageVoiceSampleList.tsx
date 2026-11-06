import { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Plus, Search, Calendar, Filter } from "lucide-react";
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

export default function ManageVoiceSampleList() {
  const { t } = useTranslation();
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
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Lấy Profile từ cả hai nguồn: GET /profiles/my-profile (chứa voiceProfiles của Customer) và GET /profiles
  const { data: myProfiles, isLoading: isLoadingMy, error: errorMy } = useMyVoiceProfiles();
  const { data: allSamples, isLoading: isLoadingAll, error: errorAll } = useVoiceSamples();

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

  const filteredSamples = useMemo(() => {
    if (!samples) return [];

    // Không hiển thị các voice profile có trạng thái "Deleted" trên giao diện
    let result = samples.filter(
      (s) => s.sampleStatus?.toLowerCase() !== "deleted"
    );

    // Đối với giao diện Customer (hoặc tài khoản không phải Admin):
    // Lọc profile thuộc về chính người dùng hiện tại
    if (isCustomerUser) {
      if (currentUser) {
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
    }

    // Status filter
    if (statusFilter !== "ALL") {
      result = result.filter(
        (s) => s.sampleStatus?.toUpperCase() === statusFilter.toUpperCase()
      );
    }

    // Search term filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter((s) => {
        const name = (s.user?.fullName || s.speaker?.fullName || "").toLowerCase();
        const email = (s.user?.email || s.speaker?.email || "").toLowerCase();
        const fileName = (s.storageObject?.originalFileName || "").toLowerCase();
        const idStr = String(s.id);
        return name.includes(term) || email.includes(term) || fileName.includes(term) || idStr.includes(term);
      });
    }

    // Sort
    result.sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return sortOrder === "newest" ? timeB - timeA : timeA - timeB;
    });

    return result;
  }, [samples, isCustomerUser, currentUser, myProfiles, statusFilter, searchTerm, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredSamples.length / pageSize));
  const paginatedSamples = filteredSamples.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t("voiceProfiles.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isCustomerUser ? t("voiceProfiles.customerSubtitle") : t("voiceProfiles.subtitle")}
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link to={uploadLink}>
            <Plus className="h-4 w-4" />
            {t("voiceProfiles.uploadNew")}
          </Link>
        </Button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="bg-card/90 backdrop-blur-md rounded-2xl border border-border/80 shadow-sm flex-1 min-w-0 w-full overflow-hidden flex flex-col">
          {/* Header/Filters inside the table card */}
          <div className="p-5 flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder={t("common.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-11 pl-9 pr-4 rounded-full border border-input bg-transparent text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="flex gap-3 w-full sm:w-auto">
              <div className="relative hidden sm:block">
                <select 
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-11 pl-4 pr-8 rounded-full border border-input bg-transparent text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-ring font-medium cursor-pointer"
                >
                  <option value="ALL">{t("common.allStatuses")}</option>
                  <option value="COMPLETED">{t("common.completed")}</option>
                  <option value="PENDING">{t("common.pending")}</option>
                </select>
              </div>
              <div className="relative hidden sm:block">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <select 
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
                  className="h-11 pl-9 pr-8 rounded-full border border-input bg-transparent text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-ring font-medium cursor-pointer"
                >
                  <option value="newest">{t("common.newest")}</option>
                  <option value="oldest">{t("common.oldest")}</option>
                </select>
              </div>
              <Button 
                variant="outline" 
                size="icon" 
                className="h-11 w-11 rounded-full shrink-0"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("ALL");
                  setSortOrder("newest");
                }}
                title={t("common.resetFilter")}
              >
                <Filter className="size-4" />
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {isPageLoading ? (
              <LoadingSpinner className="py-20" size="lg" />
            ) : error ? (
              <ErrorState 
                title={t("voiceProfiles.loadError")}
                description={t("voiceProfiles.loadErrorDesc")}
              />
            ) : !samples || samples.length === 0 ? (
              <EmptyState
                title={isCustomerUser ? t("voiceProfiles.customerEmptyTitle") : t("voiceProfiles.emptyTitle")}
                description={isCustomerUser ? t("voiceProfiles.customerEmptyDesc") : t("voiceProfiles.emptyDesc")}
              />
            ) : filteredSamples.length === 0 ? (
              searchTerm.trim() || statusFilter !== "ALL" ? (
                <div className="text-center py-16 text-muted-foreground text-sm">
                  {t("common.noResultsFound")}
                </div>
              ) : (
                <div className="text-center py-16 px-4">
                  <div className="mx-auto max-w-md space-y-3">
                    <p className="text-base font-semibold text-foreground">
                      {isCustomerUser ? t("voiceProfiles.customerEmptyTitle") : t("voiceProfiles.emptyTitle")}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {isCustomerUser ? t("voiceProfiles.customerEmptyDesc") : t("voiceProfiles.emptyDesc")}
                    </p>
                    <div className="pt-2">
                      <Button asChild size="sm">
                        <Link to={uploadLink}>
                          <Plus className="mr-1.5 h-4 w-4" />
                          {t("voiceProfiles.uploadNew")}
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              )
            ) : (
              <VoiceSampleTable 
                samples={paginatedSamples} 
                onRowClick={(id) => setSelectedSampleId(id)}
              />
            )}
          </div>
          
          {/* Pagination */}
          <div className="p-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
            <div>
              {t("common.showing")} {filteredSamples.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} – {Math.min(currentPage * pageSize, filteredSamples.length)} {t("common.of")} {filteredSamples.length} {t("common.results")}
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="size-8" 
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                   <span className="sr-only">Previous</span>
                   &lt;
                </Button>
                <span className="px-2 text-xs font-semibold text-foreground">
                  {currentPage} / {totalPages}
                </span>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="size-8" 
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                   <span className="sr-only">Next</span>
                   &gt;
                </Button>
              </div>
              <div className="flex items-center gap-2 hidden sm:flex">
                <span>{t("common.showing")}</span>
                <select 
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="h-8 pl-2 pr-6 rounded-md border border-input bg-transparent text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value={10}>10 / {t("common.rowsPerPage")}</option>
                  <option value={20}>20 / {t("common.rowsPerPage")}</option>
                  <option value={50}>50 / {t("common.rowsPerPage")}</option>
                </select>
              </div>
            </div>
          </div>
        </div>
        
        {selectedSampleId && (
          <VoiceSampleDetailModal 
            id={selectedSampleId} 
            onClose={() => setSelectedSampleId(null)} 
          />
        )}
      </div>
    </div>
  );
}

