import { z } from "zod";

export const createTicketRoomSchema = z.object({
  title: z
    .string()
    .min(1, "Tiêu đề phòng hỗ trợ là bắt buộc")
    .min(3, "Tiêu đề phải có ít nhất 3 ký tự")
    .max(200, "Tiêu đề không được vượt quá 200 ký tự"),
  initialMessage: z
    .string()
    .min(1, "Nội dung yêu cầu hỗ trợ ban đầu là bắt buộc")
    .max(2000, "Nội dung không được vượt quá 2000 ký tự"),
  storageObjectId: z.string().optional(),
});

export type CreateTicketRoomFormData = z.infer<typeof createTicketRoomSchema>;

export const assignTicketRoomSchema = z.object({
  adminId: z.string().min(1, "Vui lòng chọn System Admin để phân công xử lý"),
});

export type AssignTicketRoomFormData = z.infer<typeof assignTicketRoomSchema>;

export const updateTicketRoomStatusSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved", "closed"], {
    message: "Trạng thái không hợp lệ",
  }),
});

export type UpdateTicketRoomStatusFormData = z.infer<
  typeof updateTicketRoomStatusSchema
>;

export const sendMessageSchema = z.object({
  content: z
    .string()
    .min(1, "Tin nhắn không được để trống")
    .max(2000, "Tin nhắn tối đa 2000 ký tự"),
});

export type SendMessageFormData = z.infer<typeof sendMessageSchema>;
