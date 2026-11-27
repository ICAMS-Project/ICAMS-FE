import { RefreshCw } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useGetMeQuery } from "@/features/auth/hooks/useAuthQuery";
import { useMyWorkspaces } from "@/features/workspaces/hooks";
import { useMeetingInformation } from "@/features/meeting-information/hooks";
import { InvitedExternalMeetingsSection } from "../components/InvitedExternalMeetingsSection";
import { useTranslation } from "@/shared/i18n";

export default function InvitedMeetingsPage() {
  const { tr } = useTranslation();
  const { refetch: refetchMe, isFetching: isFetchingMe } = useGetMeQuery();
  const { refetch: refetchWorkspaces, isFetching: isFetchingWorkspaces } = useMyWorkspaces();
  const { refetch: refetchMeetings, isFetching: isFetchingMeetings } = useMeetingInformation();

  const isRefreshing = isFetchingMe || isFetchingWorkspaces || isFetchingMeetings;

  const handleRefresh = () => {
    refetchMe();
    refetchWorkspaces();
    refetchMeetings();
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {tr("Thông tin cuộc họp được mời", "Invited Meeting Information")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {tr(
              "Danh sách các cuộc họp bạn được thêm trực tiếp dù không làm thành viên của Không gian làm việc chứa cuộc họp đó.",
              "Meetings you were directly added to without being a member of their host workspace."
            )}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="h-9 text-xs gap-1.5 rounded-xl w-fit"
        >
          <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin text-primary" : ""}`} />
          <span>{tr("Làm mới", "Refresh")}</span>
        </Button>
      </div>

      <InvitedExternalMeetingsSection showHeader={false} showEmptyState />
    </div>
  );
}
