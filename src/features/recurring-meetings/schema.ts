import { z } from "zod";

export const recurringDefaultMemberSchema = z.object({
  userId: z.string().min(1, "Vui lòng chọn thành viên"),
  meetingRole: z.string().min(1, "Vui lòng chọn vai trò"),
});

export const recurringMeetingSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tiêu đề lịch họp định kỳ"),
  description: z.string().optional(),
  workspaceId: z.string().min(1, "Vui lòng chọn Không gian làm việc"),
  frequency: z.enum(["daily", "weekly", "monthly"]).default("monthly"),
  interval: z.coerce.number().int().min(1, "Chu kỳ lặp tối thiểu là 1").default(1),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
  dayOfMonth: z.coerce
    .number()
    .int()
    .min(1, "Ngày trong tháng từ 1 đến 31")
    .max(31, "Ngày trong tháng từ 1 đến 31")
    .optional(),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Định dạng giờ phải là HH:mm")
    .optional()
    .or(z.literal("")),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(5, "Thời lượng tối thiểu 5 phút")
    .max(1440, "Thời lượng tối đa 1440 phút")
    .optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  createImmediately: z.boolean().optional(),
  defaultMembers: z.array(recurringDefaultMemberSchema).optional(),
  isActive: z.boolean().optional(),
});

export type RecurringMeetingFormValues = z.infer<typeof recurringMeetingSchema>;
