import { z } from "zod";

export const MAX_WORKSPACE_NAME_LENGTH = 50;

const workspaceNameSchema = z
  .string()
  .refine(
    (val) => val.trim().length > 0,
    "Tên không gian làm việc là bắt buộc"
  )
  .refine(
    (val) => val.trim().length >= 2,
    "Tên không gian làm việc phải có ít nhất 2 ký tự"
  )
  .max(
    MAX_WORKSPACE_NAME_LENGTH,
    `Tên không gian làm việc không được vượt quá ${MAX_WORKSPACE_NAME_LENGTH} ký tự`
  )
  .refine(
    (val) => !/\s{2,}/.test(val),
    "Tên không gian làm việc không được chứa khoảng trống liên tục"
  );

const workspaceDescriptionSchema = z
  .string()
  .refine(
    (val) => !/\s{2,}/.test(val),
    "Mô tả không được chứa khoảng trống liên tục"
  )
  .refine(
    (val) => val.length === 0 || val.trim().length > 0,
    "Mô tả không được chỉ chứa khoảng trống"
  );

export const createWorkspaceSchema = z.object({
  name: workspaceNameSchema,
  description: workspaceDescriptionSchema,
  isActive: z.enum(["active", "inactive"]),
});

export type WorkspaceFormData = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = z.object({
  name: workspaceNameSchema,
  description: workspaceDescriptionSchema.optional(),
  isActive: z.enum(["active", "inactive"]),
});

export type UpdateWorkspaceFormData = z.infer<typeof updateWorkspaceSchema>;

export const assignUserSchema = z.object({
  userId: z.string().min(1, "Vui lòng chọn người dùng để gán"),
  role: z.enum(["member", "Mana", "admin"]),
});

export type AssignUserFormData = z.infer<typeof assignUserSchema>;

export const MAX_SEARCH_KEYWORD_LENGTH = 100;
const ISO_DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function isValidIsoCalendarDate(dateStr: string): boolean {
  if (!ISO_DATE_REGEX.test(dateStr)) return false;
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (year < 2000 || year > 2100) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const searchWorkspaceTranscriptsSchema = z
  .object({
    q: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập từ khóa tìm kiếm.")
      .max(
        MAX_SEARCH_KEYWORD_LENGTH,
        `Từ khóa tìm kiếm không được vượt quá ${MAX_SEARCH_KEYWORD_LENGTH} ký tự.`
      ),
    startDate: z
      .string()
      .trim()
      .min(1, "Vui lòng chọn ngày bắt đầu (Start Date).")
      .refine(
        isValidIsoCalendarDate,
        "Ngày bắt đầu (Start Date) không đúng định dạng hoặc không hợp lệ."
      ),
    endDate: z
      .string()
      .trim()
      .min(1, "Vui lòng chọn ngày kết thúc (End Date).")
      .refine(
        isValidIsoCalendarDate,
        "Ngày kết thúc (End Date) không đúng định dạng hoặc không hợp lệ."
      ),
    date: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || isValidIsoCalendarDate(val),
        "Ngày lọc (Date) không hợp lệ."
      ),
  })
  .superRefine((data, ctx) => {
    if (
      isValidIsoCalendarDate(data.startDate) &&
      isValidIsoCalendarDate(data.endDate)
    ) {
      const startMs = Date.parse(`${data.startDate}T00:00:00Z`);
      const endMs = Date.parse(`${data.endDate}T00:00:00Z`);
      if (startMs > endMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["startDate"],
          message:
            "Ngày bắt đầu (Start Date) không được lớn hơn ngày kết thúc (End Date).",
        });
      }
    }
  });

export type SearchWorkspaceTranscriptsSchemaType = z.infer<
  typeof searchWorkspaceTranscriptsSchema
>;
