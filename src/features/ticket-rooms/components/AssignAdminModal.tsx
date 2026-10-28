import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import { userService } from "@/features/users/services";
import type { User } from "@/features/users/types";
import { useAssignTicketRoom } from "../hooks";
import { isSystemAdmin } from "@/shared/utils/role";
import { ShieldAlert, UserCheck } from "lucide-react";

interface AssignAdminModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketRoomId: string;
  currentAdminId?: string | null;
  onSuccess?: () => void;
}

export function AssignAdminModal({
  open,
  onOpenChange,
  ticketRoomId,
  currentAdminId,
  onSuccess,
}: AssignAdminModalProps) {
  const [selectedAdminId, setSelectedAdminId] = useState<string>(
    currentAdminId || ""
  );
  const [admins, setAdmins] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedAdminId(currentAdminId || "");
      setIsLoadingUsers(true);
      userService
        .getAll()
        .then((users) => {
          // Lọc danh sách System Admin hoặc cho phép chọn từ danh sách
          const systemAdmins = (users || []).filter((u) =>
            isSystemAdmin(u.role)
          );
          setAdmins(systemAdmins.length > 0 ? systemAdmins : users || []);
        })
        .catch(() => {
          setAdmins([]);
        })
        .finally(() => {
          setIsLoadingUsers(false);
        });
    }
  }, [open, currentAdminId]);

  const assignMutation = useAssignTicketRoom({
    onSuccess: () => {
      onOpenChange(false);
      onSuccess?.();
    },
  });

  const handleConfirm = () => {
    if (!selectedAdminId) return;
    assignMutation.mutate({
      id: ticketRoomId,
      data: { adminId: selectedAdminId },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary font-bold">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldAlert className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base">
                Phân công System Admin xử lý
              </DialogTitle>
              <DialogDescription className="text-xs">
                Chỉ định Quản trị viên chịu trách nhiệm giải quyết yêu cầu hỗ trợ này.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="adminSelect" className="text-xs font-semibold">
              Chọn Quản trị viên (System Admin)
            </Label>
            {isLoadingUsers ? (
              <div className="text-xs text-muted-foreground py-2">
                Đang tải danh sách quản trị viên...
              </div>
            ) : (
              <select
                id="adminSelect"
                value={selectedAdminId}
                onChange={(e) => setSelectedAdminId(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                disabled={assignMutation.isPending}
              >
                <option value="">-- Chọn System Admin --</option>
                {admins.map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.fullName || admin.email} ({admin.email})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={assignMutation.isPending}
          >
            Hủy
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedAdminId || assignMutation.isPending}
            className="gap-2"
          >
            <UserCheck className="size-4" />
            {assignMutation.isPending ? "Đang phân công..." : "Xác nhận phân công"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
