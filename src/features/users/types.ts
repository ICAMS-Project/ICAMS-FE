import type { RoleInfo } from "@/features/auth/types";
import type { UserRole } from "@/shared/types";

export interface UserRoleData {
  id: string;
  name: string;
  isActive: "active" | "inactive" | string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  passwordHash?: string;
  isActive: "active" | "inactive" | string;
  createdAt: string;
  updatedAt: string;
  phoneNumber?: string | null;
  phone?: string | null;
  refreshToken?: string;
  refreshTokenExpiresAt?: string;
  profiles?: unknown[];
  role: UserRoleData | RoleInfo | UserRole;
}

export type UserListResponse = User[];

export interface UpdateUserDto {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  roleId?: string;
}

export interface EditUserModalProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface LockUserModalProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending?: boolean;
}

export interface UserDetailModalProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (user: User) => void;
}
