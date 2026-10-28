import type { CurrentUser } from "../auth/types";
import type { WorkspaceFormData } from "./schema";

export type WorkspaceRole = "member" | "Mana" | "admin" | "owner" | string;

export interface WorkspaceUser {
  workspaceId: string;
  userId: string;
  workspaceRole: WorkspaceRole;
  joinedAt: string;
  user?: CurrentUser;
}

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  isActive: "active" | "inactive" | string;
  createdAt: string;
  workspaceUsers?: WorkspaceUser[];
}

export type WorkspaceListResponse = Workspace[];

export interface CreateWorkspaceDto {
  name: string;
  description?: string;
  isActive?: "active" | "inactive" | string;
}

export interface UpdateWorkspaceDto {
  name?: string;
  description?: string;
  isActive?: "active" | "inactive" | string;
}

export interface AssignUserToWorkspaceDto {
  userId: string;
  role: WorkspaceRole;
}

export interface WorkspaceFormProps {
  defaultValues?: Partial<WorkspaceFormData>;
  onSubmit: (data: WorkspaceFormData) => void;
  isPending?: boolean;
  submitLabel?: string;
}
