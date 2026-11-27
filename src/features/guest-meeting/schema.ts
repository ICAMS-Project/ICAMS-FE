import { z } from "zod";

const optionalEmailSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    "Email không đúng định dạng"
  );

export const createGuestMeetingSchema = z.object({
  meetingInformationId: z
    .string()
    .trim()
    .min(1, "Vui lòng chọn cuộc họp cho khách mời"),
  name: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập họ và tên khách mời")
    .max(200, "Tên khách mời không được vượt quá 200 ký tự"),
  email: optionalEmailSchema.optional().default(""),
  note: z
    .string()
    .max(1000, "Ghi chú không được vượt quá 1000 ký tự")
    .optional()
    .default(""),
  file: z.instanceof(File).nullable().optional(),
  sse: z.boolean().optional().default(true),
});

export type CreateGuestMeetingFormData = z.infer<typeof createGuestMeetingSchema>;

export const updateGuestMeetingSchema = z.object({
  meetingInformationId: z.string().trim().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Tên khách mời không được để trống")
    .max(200, "Tên khách mời không được vượt quá 200 ký tự")
    .optional(),
  email: optionalEmailSchema.optional(),
  note: z
    .string()
    .max(1000, "Ghi chú không được vượt quá 1000 ký tự")
    .optional(),
  file: z.instanceof(File).nullable().optional(),
  sse: z.boolean().optional().default(true),
});

export type UpdateGuestMeetingFormData = z.infer<typeof updateGuestMeetingSchema>;
