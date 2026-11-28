export type SystemSettingType = "integer" | "boolean" | "time" | string;

export type SystemSettingValue = number | boolean | string;

export interface SystemSettingUpdatedBy {
  id: string;
  fullName: string;
  email: string;
}

export interface SystemSettingItem {
  key: string;
  label: string;
  description: string;
  type: SystemSettingType;
  unit: string | null;
  min: number | null;
  max: number | null;
  value: SystemSettingValue;
  defaultValue: SystemSettingValue;
  isDefault: boolean;
  updatedAt: string;
  updatedBy: SystemSettingUpdatedBy | null;
}

export interface SystemSettingGroup {
  group: string;
  label: string;
  settings: SystemSettingItem[];
}

export interface SystemSettingsResponse {
  groups: SystemSettingGroup[];
}

export interface UpdateSystemSettingsDto {
  values: Record<string, SystemSettingValue>;
}

export interface ResetSystemSettingsDto {
  keys?: string[];
}

export interface SystemSettingMutationResponse {
  success: boolean;
  changed?: unknown[];
  groups: SystemSettingGroup[];
}
