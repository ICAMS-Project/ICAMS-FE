import type { RagChatSession } from "@/features/rag-chat-session";

export interface RagContextUtterance {
  speaker: string;
  startTime: number | null;
  text: string;
}

export interface RagSourceItem {
  transcriptId: string;
  transcriptText: string;
  version: number;
  score: number; // 0 -> 1
  speaker: string;
  startTime: number | null;
  endTime: number | null;
  meetingInformationId: string | null;
  meetingTitle: string | null;
  meetingDate: string | null;
  workspaceId: string | null;
  workspaceName: string | null;
  audioUploadId: string | null;
  contextBefore: RagContextUtterance[];
  contextAfter: RagContextUtterance[];
}

export interface RagMatchedMeeting {
  meetingInformationId: string;
  meetingTitle: string | null;
  meetingDate: string | null;
  workspaceId: string | null;
  workspaceName: string | null;
  bestScore: number;
  matchedSegmentsCount: number;
  topSnippet: string;
  topStartTime: number | null;
  topSpeaker: string;
}

export type RagSearchMode = "vector_bge_m3" | "keyword_fallback";

export interface RagChatMessage {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  sources: RagSourceItem[];
  searchMode: RagSearchMode | null;
  createdAt: string;
}

export interface AskRagChatPayload {
  question: string;
  sessionId?: string;
  workspaceId?: string;
  meetingInformationId?: string;
  topK?: number;
  minScore?: number;
  contextWindow?: number;
}

export interface AskRagChatResponse {
  sessionId: string;
  question: string;
  searchMode: RagSearchMode;
  llmProvider: string;
  answer: string;
  matchedMeetings: RagMatchedMeeting[];
  sources: RagSourceItem[];
}

export type SearchRagPayload = Omit<AskRagChatPayload, "sessionId">;

export interface SearchRagResponse {
  searchMode: RagSearchMode;
  totalSources: number;
  matchedMeetings: RagMatchedMeeting[];
  sources: RagSourceItem[];
}

export interface RagSessionMessagesResponse {
  session: RagChatSession;
  messages: RagChatMessage[];
}
