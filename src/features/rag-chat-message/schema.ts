import { z } from "zod";

const baseQueryFields = {
  question: z.string().trim().min(1, "Vui lòng nhập câu hỏi hoặc nội dung cần tìm"),
  workspaceId: z.string().uuid("Workspace ID không hợp lệ").optional(),
  meetingInformationId: z.string().uuid("Meeting ID không hợp lệ").optional(),
  topK: z.number().int().min(1).max(20).optional(),
  minScore: z.number().min(0).max(1).optional(),
  contextWindow: z.number().int().min(0).max(5).optional(),
};

export const askRagChatSchema = z.object({
  ...baseQueryFields,
  sessionId: z.string().uuid("Session ID không hợp lệ").optional(),
});

export const searchRagSchema = z.object(baseQueryFields);

export type AskRagChatFormData = z.infer<typeof askRagChatSchema>;
export type SearchRagFormData = z.infer<typeof searchRagSchema>;
