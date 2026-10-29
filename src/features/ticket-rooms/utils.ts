import type { TicketRoom } from "./types";

export type TicketRecipientMode = "system_admin" | "workspace";

export interface TicketRecipientMeta {
  roomId: string;
  recipientMode: TicketRecipientMode;
  recipientId?: string;
  recipientName?: string;
  recipientEmail?: string;
  recipientRole?: string;
  workspaceId?: string;
  workspaceName?: string;
  updatedAt: string;
}

const STORAGE_KEY = "icams_ticket_recipients_v1";

function readMetaMap(): Record<string, TicketRecipientMeta> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveTicketRecipientMeta(meta: TicketRecipientMeta): void {
  if (typeof window === "undefined" || !meta.roomId) return;
  try {
    const map = readMetaMap();
    map[String(meta.roomId)] = meta;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getTicketRecipientMeta(
  room?: TicketRoom | null
): TicketRecipientMeta | null {
  if (!room) return null;
  const targetRoom = (room as any)?.ticketRoom || (room as any)?.room || room;
  const roomId = targetRoom?.id || (targetRoom as any)?._id;
  if (!roomId) return null;

  const map = readMetaMap();
  const saved = map[String(roomId)];
  if (saved) return saved;

  const assigned = targetRoom?.assignedAdmin as any;
  if (assigned) {
    return {
      roomId: String(roomId),
      recipientMode: "system_admin",
      recipientId: assigned.id ? String(assigned.id) : undefined,
      recipientName: assigned.fullName || assigned.email || "System Admin",
      recipientEmail: assigned.email,
      updatedAt: targetRoom?.updatedAt || targetRoom?.createdAt || "",
    };
  }

  return null;
}

