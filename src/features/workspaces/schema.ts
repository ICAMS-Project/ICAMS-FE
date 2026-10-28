import { z } from "zod";

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .min(1, "Tên không gian làm việc là bắt buộc")
    .min(2, "Tên không gian làm việc phải có ít nhất 2 ký tự"),
  description: z.string(),
  isActive: z.enum(["active", "inactive"]),
});

export type WorkspaceFormData = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = z.object({
  name: z
    .string()
    .min(1, "Tên không gian làm việc là bắt buộc")
    .min(2, "Tên không gian làm việc phải có ít nhất 2 ký tự"),
  description: z.string().optional(),
  isActive: z.enum(["active", "inactive"]),
});

export type UpdateWorkspaceFormData = z.infer<typeof updateWorkspaceSchema>;

export const assignUserSchema = z.object({
  userId: z.string().min(1, "Vui lòng chọn người dùng để gán"),
  role: z.enum(["member", "Mana", "admin"]),
});

export type AssignUserFormData = z.infer<typeof assignUserSchema>;
