import type { SystemSettingItem } from "./types";

const GROUP_LABELS_EN: Record<string, string> = {
  auth: "Security & Login",
  ticket: "Support Ticket Anti-Spam",
  backup: "Backup & Audit Log",
};

const GROUP_LABELS_VI: Record<string, string> = {
  auth: "Bảo mật và đăng nhập",
  ticket: "Chống spam ticket hỗ trợ",
  backup: "Backup và audit log",
};

const SETTING_I18N: Record<
  string,
  {
    vi?: { label?: string; description?: string };
    en: { label: string; description: string };
  }
> = {
  "auth.max_login_attempts": {
    en: {
      label: "Max failed login attempts before account lock",
      description:
        "Account will be locked (banned) after reaching this many failed password attempts and must be unlocked by an admin.",
    },
  },
  "auth.login_attempt_window_hours": {
    en: {
      label: "Failed login attempt counting window",
      description:
        "Failed attempts accumulate within this window; the counter resets once the window expires.",
    },
  },
  "auth.otp_expiry_minutes": {
    en: {
      label: "OTP code expiration",
      description:
        "Applies to registration, resend OTP, and forgot password OTP codes.",
    },
  },
  "auth.max_otp_attempts": {
    en: {
      label: "Max failed OTP attempts before lock",
      description:
        "OTP verification for the account will be temporarily locked after this many failed attempts.",
    },
  },
  "auth.otp_lock_minutes": {
    en: {
      label: "OTP lock duration",
      description:
        "Duration to temporarily lock OTP functionality after exceeding allowed attempts.",
    },
  },
  "auth.access_token_expiry_minutes": {
    en: {
      label: "Session lifetime (access token)",
      description:
        "Applies only to new logins or token refreshes after changing. 1440 minutes = 1 day.",
    },
  },
  "ticket.cooldown_seconds": {
    en: {
      label: "Cooldown between ticket submissions",
      description:
        "Minimum interval between two consecutive ticket submissions from the same user / IP.",
    },
  },
  "ticket.short_window_minutes": {
    en: {
      label: "Short-term rate limit window",
      description:
        "Time window used for \"Max tickets in short-term window\".",
    },
  },
  "ticket.max_per_short_window": {
    en: {
      label: "Max tickets in short-term window",
      description:
        "Maximum tickets allowed within the short-term window (default 15 minutes).",
    },
  },
  "ticket.max_per_day": {
    en: {
      label: "Max tickets per day",
      description: "Maximum tickets allowed within 24 hours.",
    },
  },
  "ticket.duplicate_window_minutes": {
    en: {
      label: "Duplicate content block window",
      description:
        "Within this window, tickets with identical content to a previous ticket will be blocked.",
    },
  },
  "ticket.max_open_per_user": {
    en: {
      label: "Max open tickets per user",
      description:
        "Maximum number of tickets in \"open\" status per user at a time.",
    },
  },
  "ticket.guest_chat_max_messages": {
    en: {
      label: "Max guest chat messages",
      description:
        "Maximum chat messages a guest can send within the chat rate-limit window below.",
    },
  },
  "ticket.guest_chat_window_seconds": {
    en: {
      label: "Guest chat rate-limit window",
      description:
        "Time window used for \"Max guest chat messages\".",
    },
  },
  "backup.enabled": {
    vi: {
      label: "Bật backup database hằng ngày",
      description: "Tự động backup toàn bộ database.",
    },
    en: {
      label: "Enable daily database backup",
      description: "Automatically back up the entire database.",
    },
  },
  "backup.time": {
    en: {
      label: "Backup schedule time (Vietnam time)",
      description:
        "HH:mm format in Vietnam time (UTC+7). The backup schedule updates immediately after saving.",
    },
  },
  "audit_log.retention_days": {
    en: {
      label: "Audit log retention days",
      description:
        "Audit logs older than this number of days are purged after each successful backup.",
    },
  },
};

const UNIT_EN_MAP: Record<string, string> = {
  lần: "times",
  giờ: "hours",
  phút: "minutes",
  giây: "seconds",
  ticket: "tickets",
  tin: "messages",
  ngày: "days",
};

export function localizeSettingGroupLabel(
  groupKey: string,
  fallbackLabel: string,
  isEnglish: boolean
): string {
  if (isEnglish) {
    return GROUP_LABELS_EN[groupKey] || fallbackLabel;
  }
  return GROUP_LABELS_VI[groupKey] || fallbackLabel;
}

export function localizeSettingItem(
  setting: SystemSettingItem,
  isEnglish: boolean
): SystemSettingItem {
  const entry = SETTING_I18N[setting.key];
  const localizedLabel = isEnglish
    ? entry?.en.label || setting.label
    : entry?.vi?.label || setting.label;
  const localizedDescription = isEnglish
    ? entry?.en.description || setting.description
    : entry?.vi?.description || setting.description;
  const localizedUnit =
    isEnglish && setting.unit
      ? UNIT_EN_MAP[setting.unit] || setting.unit
      : setting.unit;

  return {
    ...setting,
    label: localizedLabel,
    description: localizedDescription,
    unit: localizedUnit,
  };
}
