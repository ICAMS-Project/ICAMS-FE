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
  phoneNumber: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        if (!/^[0-9+\s\-().]+$/.test(val)) return false;
        const normalized = val.replace(/[\s\-().]/g, "");
        return /^(0\d{9,10}|\+[1-9]\d{7,14})$/.test(normalized);
      },
      "Số điện thoại không hợp lệ (VD: 0987654321 hoặc +84987654321)"
    ),
  roleId: z.string().optional(),
});

export type UpdateUserFormData = z.infer<typeof updateUserSchema>;
