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

export interface UserPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface GetUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
}

export type UserListResponse = User[] & {
  data?: User[];
  meta?: UserPaginationMeta;
};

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
