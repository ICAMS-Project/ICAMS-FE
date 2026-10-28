import { z } from "zod";

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, { message: "Họ và tên là bắt buộc" })
      .min(2, { message: "Họ và tên phải có ít nhất 2 ký tự" }),

    email: z
      .string()
      .trim()
      .min(1, { message: "Email là bắt buộc" })
      .email({ message: "Email không đúng định dạng" }),

    password: z
      .string()
      .min(1, { message: "Mật khẩu là bắt buộc" })
      .min(8, { message: "Mật khẩu tối thiểu 8 ký tự" })
      .refine((val) => /[A-Z]/.test(val), {
        message: "Phải có ít nhất 1 chữ hoa",
      })
      .refine((val) => /[0-9]/.test(val), {
        message: "Phải có ít nhất 1 số",
      })
      .refine((val) => /[!@#$%^&*]/.test(val), {
        message: "Phải có ít nhất 1 ký tự đặc biệt (!@#$%^&*)",
      }),

    confirmPassword: z
      .string()
      .min(1, { message: "Vui lòng xác nhận mật khẩu" }),
  })
  .superRefine(({ password, confirmPassword }, ctx) => {
    if (confirmPassword !== password) {
      ctx.addIssue({
        code: "custom",
        message: "Nhập lại mật khẩu không khớp",
        path: ["confirmPassword"],
      });
    }
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Email là bắt buộc" })
    .email({ message: "Email không đúng định dạng" }),
  password: z.string().min(1, { message: "Mật khẩu là bắt buộc" }),
  rememberMe: z.boolean().optional(),
});

export const resendOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Email là bắt buộc" })
    .email({ message: "Email không đúng định dạng" }),
});

export const verifyEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Email là bắt buộc" })
    .email({ message: "Email không đúng định dạng" }),
  otp: z
    .string()
    .trim()
    .min(1, { message: "Mã OTP là bắt buộc" }),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Email là bắt buộc" })
    .email({ message: "Email không đúng định dạng" }),
});

export const resetPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, { message: "Email là bắt buộc" })
      .email({ message: "Email không đúng định dạng" }),
    otp: z
      .string()
      .trim()
      .min(1, { message: "Mã OTP là bắt buộc" }),
    newPassword: z
      .string()
      .min(1, { message: "Mật khẩu mới là bắt buộc" })
      .min(8, { message: "Mật khẩu tối thiểu 8 ký tự" })
      .refine((val) => /[A-Z]/.test(val), {
        message: "Phải có ít nhất 1 chữ hoa",
      })
      .refine((val) => /[0-9]/.test(val), {
        message: "Phải có ít nhất 1 số",
      })
      .refine((val) => /[!@#$%^&*]/.test(val), {
        message: "Phải có ít nhất 1 ký tự đặc biệt (!@#$%^&*)",
      }),
    confirmPassword: z
      .string()
      .min(1, { message: "Vui lòng xác nhận mật khẩu mới" }),
  })
  .superRefine(({ newPassword, confirmPassword }, ctx) => {
    if (confirmPassword !== newPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Nhập lại mật khẩu không khớp",
        path: ["confirmPassword"],
      });
    }
  });

export const changePasswordSchema = z
  .object({
    oldPassword: z
      .string()
      .min(1, { message: "Mật khẩu hiện tại là bắt buộc" }),
    newPassword: z
      .string()
      .min(1, { message: "Mật khẩu mới là bắt buộc" })
      .min(8, { message: "Mật khẩu tối thiểu 8 ký tự" })
      .refine((val) => /[A-Z]/.test(val), {
        message: "Phải có ít nhất 1 chữ hoa",
      })
      .refine((val) => /[0-9]/.test(val), {
        message: "Phải có ít nhất 1 số",
      })
      .refine((val) => /[!@#$%^&*]/.test(val), {
        message: "Phải có ít nhất 1 ký tự đặc biệt (!@#$%^&*)",
      }),
    confirmPassword: z
      .string()
      .min(1, { message: "Vui lòng xác nhận mật khẩu mới" }),
  })
  .superRefine(({ newPassword, confirmPassword }, ctx) => {
    if (confirmPassword !== newPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Nhập lại mật khẩu mới không khớp",
        path: ["confirmPassword"],
      });
    }
  });

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, { message: "Họ và tên là bắt buộc" })
    .min(2, { message: "Họ và tên phải có ít nhất 2 ký tự" }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Email là bắt buộc" })
    .email({ message: "Email không đúng định dạng" }),
  phoneNumber: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.trim() === "" || /^[0-9+\s\-()]{8,15}$/.test(val.trim()),
      {
        message: "Số điện thoại không hợp lệ (8-15 ký tự số)",
      }
    ),
});

export type LoginSchemaType = z.infer<typeof loginSchema>;
export type RegisterFormInput = z.input<typeof registerSchema>;
export type RegisterSchemaType = z.infer<typeof registerSchema>;
export type ResendOtpSchemaType = z.infer<typeof resendOtpSchema>;
export type VerifyEmailSchemaType = z.infer<typeof verifyEmailSchema>;
export type ForgotPasswordSchemaType = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormInput = z.input<typeof resetPasswordSchema>;
export type ResetPasswordSchemaType = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordFormInput = z.input<typeof changePasswordSchema>;
export type ChangePasswordSchemaType = z.infer<typeof changePasswordSchema>;
export type UpdateProfileSchemaType = z.infer<typeof updateProfileSchema>;

