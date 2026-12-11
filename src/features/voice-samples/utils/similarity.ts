import type { VoiceSample } from "../types";
import { isDeletedVoiceSampleStatus } from "./status";

/**
 * Ngưỡng Cosine Similarity để xác định 2 mẫu giọng nói (Voice Profile)
 * của 2 tài khoản khác nhau bị trùng lặp (cùng một người nói hoặc cùng file âm thanh).
 */
export const DUPLICATE_VOICE_SIMILARITY_THRESHOLD = 0.8;

/**
 * Hàm tính độ tương đồng Cosine (Cosine Similarity) giữa 2 vector embedding.
 * Trả về giá trị trong khoảng [-1, 1] (1 = giống hệt nhau 100%).
 */
export function getCosineSimilarity(vecA: number[], vecB: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  const length = Math.min(vecA.length, vecB.length);
  if (length === 0) return 0;

  for (let i = 0; i < length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Chuyển đổi trường `embedding` từ API (có thể là chuỗi JSON, chuỗi số phân cách bởi dấu phẩy,
 * hoặc mảng number[]) sang mảng `number[]` chuẩn để tính toán.
 */
export function parseEmbeddingVector(embedding: unknown): number[] | null {
  if (!embedding) return null;

  if (Array.isArray(embedding)) {
    const nums = embedding.map((v) => Number(v)).filter((n) => Number.isFinite(n));
    return nums.length > 0 ? nums : null;
  }

  if (typeof embedding === "string") {
    const trimmed = embedding.trim();
    if (!trimmed) return null;

    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const nums = parsed.map((v) => Number(v)).filter((n) => Number.isFinite(n));
        return nums.length > 0 ? nums : null;
      }
      if (parsed && typeof parsed === "object") {
        const candidate =
          (parsed as Record<string, unknown>).vector ||
          (parsed as Record<string, unknown>).embedding ||
          (parsed as Record<string, unknown>).data ||
          (parsed as Record<string, unknown>).values;
        if (Array.isArray(candidate)) {
          const nums = candidate.map((v) => Number(v)).filter((n) => Number.isFinite(n));
          return nums.length > 0 ? nums : null;
        }
      }
    } catch {
      // Fallback: parse chuỗi dạng "[0.1, 0.2, ...]" hoặc "{0.1, 0.2, ...}"
    }

    const cleaned = trimmed.replace(/^[[{(\s]+|[\]})\s]+$/g, "");
    if (!cleaned) return null;

    const parts = cleaned.split(/[,;\s]+/).filter(Boolean);
    if (parts.length < 2) return null;

    const nums = parts.map((p) => Number(p));
    if (nums.every((n) => Number.isFinite(n))) {
      return nums;
    }
  }

  if (typeof embedding === "object") {
    const obj = embedding as Record<string, unknown>;
    const candidate = obj.vector || obj.embedding || obj.data || obj.values;
    if (Array.isArray(candidate)) {
      const nums = candidate.map((v) => Number(v)).filter((n) => Number.isFinite(n));
      return nums.length > 0 ? nums : null;
    }
  }

  return null;
}

/**
 * Lấy định danh chủ sở hữu của một VoiceSample (ưu tiên userId, sau đó email).
 */
export function getVoiceSampleOwnerKey(sample: VoiceSample): string {
  const uid =
    sample.userId ||
    sample.user?.id ||
    sample.speakerId ||
    sample.speaker?.id;
  if (uid !== undefined && uid !== null && String(uid).trim() !== "") {
    return `id:${String(uid).trim().toLowerCase()}`;
  }

  const email = (sample.user?.email || sample.speaker?.email || "")
    .trim()
    .toLowerCase();
  if (email) {
    return `email:${email}`;
  }

  return `sample:${String(sample.id)}`;
}

export interface DuplicateVoiceMatch {
  sampleA: VoiceSample;
  sampleB: VoiceSample;
  ownerNameA: string;
  ownerNameB: string;
  ownerEmailA?: string;
  ownerEmailB?: string;
  similarity: number;
}

/**
 * Kiểm tra tất cả các VoiceSample đang hoạt động và tìm các cặp thuộc về 2 tài khoản KHÁC NHAU
 * nhưng có độ tương đồng giọng nói (Cosine Similarity) >= threshold.
 */
export function findCrossAccountDuplicateVoices(
  samples: VoiceSample[],
  threshold: number = DUPLICATE_VOICE_SIMILARITY_THRESHOLD
): DuplicateVoiceMatch[] {
  if (!Array.isArray(samples) || samples.length < 2) return [];

  // Chỉ xét các mẫu giọng chưa bị xóa và có vector embedding hợp lệ
  const validItems = samples
    .filter((s) => s && !isDeletedVoiceSampleStatus(s.sampleStatus))
    .map((sample) => ({
      sample,
      vector: parseEmbeddingVector(sample.embedding),
      ownerKey: getVoiceSampleOwnerKey(sample),
      ownerId: String(
        sample.userId || sample.user?.id || sample.speakerId || sample.speaker?.id || ""
      )
        .trim()
        .toLowerCase(),
      ownerEmail: (sample.user?.email || sample.speaker?.email || "")
        .trim()
        .toLowerCase(),
    }))
    .filter(
      (item): item is typeof item & { vector: number[] } =>
        item.vector !== null && item.vector.length > 0
    );

  const matches: DuplicateVoiceMatch[] = [];
  const seenAccountPairs = new Set<string>();

  for (let i = 0; i < validItems.length; i++) {
    for (let j = i + 1; j < validItems.length; j++) {
      const a = validItems[i];
      const b = validItems[j];

      // Bỏ qua nếu cùng 1 tài khoản (cùng userId hoặc cùng email)
      if (a.ownerKey === b.ownerKey) continue;
      if (a.ownerId && b.ownerId && a.ownerId === b.ownerId) continue;
      if (a.ownerEmail && b.ownerEmail && a.ownerEmail === b.ownerEmail) continue;

      const similarity = getCosineSimilarity(a.vector, b.vector);
      if (similarity >= threshold) {
        const pairKey = [a.ownerKey, b.ownerKey].sort().join("<->");
        if (seenAccountPairs.has(pairKey)) continue;
        seenAccountPairs.add(pairKey);

        matches.push({
          sampleA: a.sample,
          sampleB: b.sample,
          ownerNameA:
            a.sample.user?.fullName ||
            a.sample.speaker?.fullName ||
            a.sample.user?.email ||
            `User #${a.sample.id}`,
          ownerNameB:
            b.sample.user?.fullName ||
            b.sample.speaker?.fullName ||
            b.sample.user?.email ||
            `User #${b.sample.id}`,
          ownerEmailA: a.sample.user?.email || a.sample.speaker?.email,
          ownerEmailB: b.sample.user?.email || b.sample.speaker?.email,
          similarity,
        });
      }
    }
  }

  return matches.sort((x, y) => y.similarity - x.similarity);
}

