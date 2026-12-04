import { z } from "zod";

export const createRagChatSessionSchema = z.object({
  title: z
    .string()
    .trim()
    .max(255, "Tiêu đề tối đa 255 ký tự")
    .optional(),
  workspaceId: z.string().uuid("Workspace ID không hợp lệ").nullable().optional(),
});

export const updateRagChatSessionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Tiêu đề không được để trống")
    .max(255, "Tiêu đề tối đa 255 ký tự")
    .optional(),
  workspaceId: z.string().uuid("Workspace ID không hợp lệ").nullable().optional(),
});

export type CreateRagChatSessionFormData = z.infer<typeof createRagChatSessionSchema>;
export type UpdateRagChatSessionFormData = z.infer<typeof updateRagChatSessionSchema>;
