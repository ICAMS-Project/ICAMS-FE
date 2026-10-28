import { z } from "zod";

export const createRoleSchema = z.object({
  name: z
    .string()
    .min(1, "Tên vai trò là bắt buộc")
    .min(2, "Tên vai trò phải có ít nhất 2 ký tự"),
  isActive: z.enum(["active", "inactive"]),
});

export type CreateRoleFormData = z.infer<typeof createRoleSchema>;

export const updateRoleSchema = z.object({
  name: z
    .string()
    .min(1, "Tên vai trò là bắt buộc")
    .min(2, "Tên vai trò phải có ít nhất 2 ký tự"),
  isActive: z.enum(["active", "inactive"]),
});

export type UpdateRoleFormData = z.infer<typeof updateRoleSchema>;

export const assignUserRoleSchema = z.object({
  userId: z.string().min(1, "Vui lòng chọn người dùng để gán vai trò"),
  roleId: z.string().min(1, "Vui lòng chọn vai trò"),
});

export type AssignUserRoleFormData = z.infer<typeof assignUserRoleSchema>;
