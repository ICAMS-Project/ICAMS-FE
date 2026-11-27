import { z } from "zod";

const meetingTitleSchema = z
  .string()
  .refine(
    (val) => val.trim().length > 0,
    "Tiêu đề cuộc họp là bắt buộc"
  )
  .refine(
    (val) => val.trim().length >= 2,
    "Tiêu đề phải có ít nhất 2 ký tự"
  )
  .refine(
    (val) => !/\s{2,}/.test(val),
    "Tiêu đề cuộc họp không được chứa khoảng trống liên tục"
  );

const meetingDescriptionSchema = z
  .string()
  .refine(
    (val) => !/\s{2,}/.test(val),
    "Mô tả cuộc họp không được chứa khoảng trống liên tục"
  )
  .refine(
    (val) => val.length === 0 || val.trim().length > 0,
    "Mô tả cuộc họp không được chỉ chứa khoảng trống"
  );

export const createMeetingInformationSchema = z.object({
  title: meetingTitleSchema,
  scheduledStart: z
    .string()
    .min(1, "Thời gian bắt đầu cuộc họp là bắt buộc"),
  description: meetingDescriptionSchema.optional(),
  workspaceId: z
    .string()
    .min(1, "Vui lòng chọn hoặc cung cấp Không gian làm việc (Workspace)"),
});

export type CreateMeetingInformationFormData = z.infer<typeof createMeetingInformationSchema>;

export const updateMeetingInformationSchema = z.object({
  title: meetingTitleSchema,
  scheduledStart: z
    .string()
    .min(1, "Thời gian bắt đầu cuộc họp là bắt buộc"),
  description: meetingDescriptionSchema.optional(),
  workspaceId: z.string().optional(),
});

export type UpdateMeetingInformationFormData = z.infer<typeof updateMeetingInformationSchema>;

export const addMeetingInformationUserSchema = z.object({
  userId: z.string().min(1, "Vui lòng chọn người dùng để thêm vào cuộc họp"),
  meetingRole: z.enum(["Manager", "Participant", "Secretary"]),
});

export type AddMeetingInformationUserFormData = z.infer<typeof addMeetingInformationUserSchema>;
