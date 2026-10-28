import { z } from "zod";

export const createMeetingRecordSchema = z.object({
  title: z
    .string()
    .min(1, "Tiêu đề cuộc họp là bắt buộc")
    .min(2, "Tiêu đề phải có ít nhất 2 ký tự"),
  scheduledStart: z
    .string()
    .min(1, "Thời gian bắt đầu cuộc họp là bắt buộc"),
  description: z.string().optional(),
  workspaceId: z
    .string()
    .min(1, "Vui lòng chọn hoặc cung cấp Không gian làm việc (Workspace)"),
});

export type CreateMeetingRecordFormData = z.infer<typeof createMeetingRecordSchema>;

export const updateMeetingRecordSchema = z.object({
  title: z
    .string()
    .min(1, "Tiêu đề cuộc họp là bắt buộc")
    .min(2, "Tiêu đề phải có ít nhất 2 ký tự"),
  scheduledStart: z
    .string()
    .min(1, "Thời gian bắt đầu cuộc họp là bắt buộc"),
  description: z.string().optional(),
  workspaceId: z.string().optional(),
});

export type UpdateMeetingRecordFormData = z.infer<typeof updateMeetingRecordSchema>;

export const addMeetingRecordUserSchema = z.object({
  userId: z.string().min(1, "Vui lòng chọn người dùng để thêm vào cuộc họp"),
  meetingRole: z.enum(["Manager", "Participant", "Secretary"]),
});

export type AddMeetingRecordUserFormData = z.infer<typeof addMeetingRecordUserSchema>;
