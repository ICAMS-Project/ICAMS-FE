import { z } from "zod";

export const updateUserSchema = z.object({
  fullName: z
    .string()
    .min(1, "Họ và tên là bắt buộc")
    .min(2, "Họ và tên phải có ít nhất 2 ký tự"),
  email: z
    .string()
    .min(1, "Email là bắt buộc")
    .email("Email không hợp lệ"),
  phoneNumber: z.string().optional(),
  roleId: z.string().optional(),
});

export type UpdateUserFormData = z.infer<typeof updateUserSchema>;
