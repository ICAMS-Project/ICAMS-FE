import type { RagMatchedMeeting, RagSourceItem } from "./types";

export function formatTimestamp(seconds: number | null): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) {
    return "00:00";
  }
  const total = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

/**
 * Gom nhóm mảng sources từ lịch sử tin nhắn thành danh sách RagMatchedMeeting
 * (dùng khi load lịch sử từ GET /rag-chat-messages/session/:sessionId).
 */
export function groupSourcesToMatchedMeetings(
  sources: RagSourceItem[]
): RagMatchedMeeting[] {
  const map = new Map<string, RagMatchedMeeting>();

  for (const src of sources) {
    if (!src.meetingInformationId) continue;
    const existing = map.get(src.meetingInformationId);
    if (!existing) {
      map.set(src.meetingInformationId, {
        meetingInformationId: src.meetingInformationId,
        meetingTitle: src.meetingTitle,
        meetingDate: src.meetingDate,
        workspaceId: src.workspaceId,
        workspaceName: src.workspaceName,
        bestScore: src.score,
        matchedSegmentsCount: 1,
        topSnippet: src.transcriptText,
        topStartTime: src.startTime,
        topSpeaker: src.speaker,
      });
    } else {
      existing.matchedSegmentsCount += 1;
      if (src.score > existing.bestScore) {
        existing.bestScore = src.score;
        existing.topSnippet = src.transcriptText;
        existing.topStartTime = src.startTime;
        existing.topSpeaker = src.speaker;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.bestScore - a.bestScore);
}
