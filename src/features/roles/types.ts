export interface Role {
  id: string;
  name: string;
  isActive: "active" | "inactive" | string;
  createdAt?: string;
  updatedAt?: string;
}

export type RoleListResponse = Role[];

export interface CreateRoleDto {
  name: string;
  isActive: "active" | "inactive" | string;
}

export interface UpdateRoleDto {
  name: string;
  isActive: "active" | "inactive" | string;
}

export interface CreateRoleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface EditRoleModalProps {
  role: Role | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ToggleRoleStatusModalProps {
  role: Role | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending?: boolean;
}

export interface RoleDetailModalProps {
  role: Role | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (role: Role) => void;
  onToggleStatus?: (role: Role) => void;
  onAssign?: (role: Role) => void;
}

export interface AssignRoleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultRoleId?: string;
  defaultUserId?: string;
}

