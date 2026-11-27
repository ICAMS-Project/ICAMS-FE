import { z } from "zod";

export const getMeetingPdfSchema = z.object({
  meetingInformationId: z
    .string()
    .trim()
    .min(1, "Vui lòng chọn cuộc họp (Meeting Information ID)"),
  format: z.enum(["json"]).optional().default("json"),
  redirect: z.boolean().optional().default(false),
});

export type GetMeetingPdfFormData = z.infer<typeof getMeetingPdfSchema>;

export const sendMeetingPdfEmailSchema = z.object({
  meetingInformationId: z
    .string()
    .trim()
    .min(1, "Vui lòng chọn cuộc họp để gửi email PDF"),
});

export type SendMeetingPdfEmailFormData = z.infer<
  typeof sendMeetingPdfEmailSchema
>;
