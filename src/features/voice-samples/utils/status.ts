/**
 * Kiểm tra trạng thái mẫu giọng nói đã bị xóa mềm (backend có thể trả về "deleted" hoặc "inactive").
 */
export function isDeletedVoiceSampleStatus(sampleStatus?: string | null): boolean {
  const normalized = sampleStatus?.trim().toLowerCase();
  return normalized === "deleted" || normalized === "inactive";
}
