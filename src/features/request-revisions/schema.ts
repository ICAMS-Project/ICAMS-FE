import { z } from "zod";

export const requestRevisionStatusEnum = z.enum(
  ["pending", "in_progress", "approved", "rejected", "completed", "yes", "no"],
  {
    message: "Trạng thái yêu cầu chỉnh sửa không hợp lệ",
  }
);

export const createRequestRevisionSchema = z.object({
  content: z
    .string()
    .max(3000, "Nội dung không được vượt quá 3000 ký tự")
    .optional()
    .default(""),
  meetingInformationId: z
    .string()
    .min(1, "Vui lòng chọn cuộc họp (Meeting Information) cần chỉnh sửa"),
  managerId: z
    .string()
    .min(1, "Vui lòng cung cấp ID người quản lý / chủ trì gửi yêu cầu"),
  secretaryId: z
    .string()
    .min(1, "Vui lòng chọn Thư ký chịu trách nhiệm cập nhật biên bản"),
  status: requestRevisionStatusEnum.default("pending"),
});

export type CreateRequestRevisionFormData = z.infer<
  typeof createRequestRevisionSchema
>;

export const updateRequestRevisionSchema = z.object({
  content: z
    .string()
    .max(3000, "Nội dung không được vượt quá 3000 ký tự")
    .optional(),
  meetingInformationId: z.string().optional(),
  meetingId: z.string().optional(),
  managerId: z.string().optional(),
  secretaryId: z.string().optional(),
  status: requestRevisionStatusEnum.optional(),
  emails: z
    .array(z.string().trim().email("Email không đúng định dạng"))
    .optional(),
});

export type UpdateRequestRevisionFormData = z.infer<
  typeof updateRequestRevisionSchema
>;

export const updateRevisionStatusSchema = z.object({
  status: requestRevisionStatusEnum,
  emails: z
    .array(z.string().trim().email("Email không đúng định dạng"))
    .optional(),
});

export type UpdateRevisionStatusFormData = z.infer<
  typeof updateRevisionStatusSchema
>;
