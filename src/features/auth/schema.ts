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
      .toLowerCase()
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
    .toLowerCase()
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
      .toLowerCase()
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
    .min(2, { message: "Họ và tên phải có ít nhất 2 ký tự" })
    .max(50, { message: "Họ và tên không được vượt quá 50 ký tự" }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Email là bắt buộc" })
    .email({ message: "Email không đúng định dạng" }),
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
      {
        message: "Số điện thoại không hợp lệ (VD: 0987654321 hoặc +84987654321)",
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

const AUTH_ERROR_TRANSLATIONS: Record<string, string> = {
  "Họ và tên là bắt buộc": "Full name is required",
  "Họ và tên phải có ít nhất 2 ký tự": "Full name must be at least 2 characters",
  "Họ và tên không được vượt quá 50 ký tự": "Full name must not exceed 50 characters",
  "Email là bắt buộc": "Email is required",
  "Email không đúng định dạng": "Invalid email format",
  "Mật khẩu là bắt buộc": "Password is required",
  "Mật khẩu mới là bắt buộc": "New password is required",
  "Mật khẩu hiện tại là bắt buộc": "Current password is required",
  "Mật khẩu tối thiểu 8 ký tự": "Password must be at least 8 characters",
  "Phải có ít nhất 1 chữ hoa": "Must contain at least 1 uppercase letter",
  "Phải có ít nhất 1 số": "Must contain at least 1 number",
  "Phải có ít nhất 1 ký tự đặc biệt (!@#$%^&*)":
    "Must contain at least 1 special character (!@#$%^&*)",
  "Vui lòng xác nhận mật khẩu": "Please confirm your password",
  "Vui lòng xác nhận mật khẩu mới": "Please confirm your new password",
  "Nhập lại mật khẩu không khớp": "Passwords do not match",
  "Nhập lại mật khẩu mới không khớp": "New passwords do not match",
  "Mã OTP là bắt buộc": "OTP code is required",
  "Số điện thoại không hợp lệ (VD: 0987654321 hoặc +84987654321)":
    "Invalid phone number (e.g. 0987654321 or +84987654321)",
};

export function translateAuthError(
  message: string | undefined,
  tr: (vi: string, en: string) => string,
): string | undefined {
  if (!message) return undefined;
  const enMsg = AUTH_ERROR_TRANSLATIONS[message];
  return enMsg ? tr(message, enMsg) : message;
}


