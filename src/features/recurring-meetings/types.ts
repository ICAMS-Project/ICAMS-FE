import type { CurrentUser } from "../auth/types";
import type { User } from "../users/types";
import type { MeetingRole, MeetingInformationWorkspace } from "../meeting-information/types";

export type RecurringFrequency = "daily" | "weekly" | "monthly" | string;

export interface RecurringDefaultMember {
  userId: string;
  meetingRole: MeetingRole;
}

export interface RecurringMeeting {
  id: string;
  title: string;
  description?: string | null;
  creatorId?: string;
  creator?: CurrentUser | User | null;
  workspaceId: string;
  workspace?: MeetingInformationWorkspace | null;
  frequency: RecurringFrequency;
  interval: number;
  daysOfWeek?: number[] | null;
  dayOfMonth?: number | null;
  startTime?: string | null;
  durationMinutes?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  isActive: boolean;
  defaultMembers?: RecurringDefaultMember[] | null;
  nextRunAt?: string | null;
  lastRunAt?: string | null;
  lastMeetingId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRecurringMeetingDto {
  title: string;
  description?: string;
  workspaceId: string;
  frequency?: RecurringFrequency;
  interval?: number;
  daysOfWeek?: number[];
  dayOfMonth?: number;
  startTime?: string;
  timeOfDay?: string;
  durationMinutes?: number;
  startDate?: string;
  scheduledStart?: string;
  endDate?: string;
  createImmediately?: boolean;
  defaultMembers?: RecurringDefaultMember[];
  memberIds?: string[];
}

export interface UpdateRecurringMeetingDto extends Partial<CreateRecurringMeetingDto> {
  isActive?: boolean;
}

export interface CreateRecurringMeetingResponse {
  message?: string;
  schedule: RecurringMeeting;
}
