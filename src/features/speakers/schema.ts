import { z } from "zod";

export const speakerSchema = z.object({
  fullName: z
    .string()
    .min(1, "Họ và tên là bắt buộc")
    .min(2, "Họ và tên phải có ít nhất 2 ký tự"),
  email: z
    .string()
    .min(1, "Email là bắt buộc")
    .email("Email không hợp lệ"),
  speakerType: z
    .string()
    .min(1, "Loại diễn giả là bắt buộc"),
});

export type SpeakerFormData = z.infer<typeof speakerSchema>;
