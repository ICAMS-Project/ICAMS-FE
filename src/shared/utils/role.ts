import type { RoleInfo } from "@/features/auth/types";
import type { UserRole } from "@/shared/types";
import { useLanguageStore } from "@/shared/i18n";

export type RoleInput = string | RoleInfo | UserRole | null | undefined;

/**
 * Trích xuất tên role dạng chuỗi chuẩn hóa từ đối tượng RoleInfo hoặc string
 */
export const extractRoleName = (role: RoleInput): string => {
  if (!role) return "";
  if (typeof role === "object" && "name" in role && role.name) {
    return String(role.name).trim();
  }
  return String(role).trim();
};

/**
 * Kiểm tra xem role có phải là System Admin hoặc Admin hay không
 * Chấp nhận: "system admin", "system_admin", "systemadmin", "admin", "Admin", "SYSTEM ADMIN", ...
 */
export const isSystemAdmin = (role: RoleInput): boolean => {
  if (!role) return false;
  const raw = extractRoleName(role);
  if (!raw) return false;

  const normalized = raw.toLowerCase().replace(/[\s_-]+/g, "");
  return normalized === "systemadmin" || normalized === "admin";
};

/**
 * Kiểm tra xem vai trò có phải là Customer (Khách hàng) hay không
 * Chấp nhận: "customer", "Customer", "CUSTOMER", "khachhang", ...
 */
export const isCustomer = (role: RoleInput): boolean => {
  if (!role) return false;
  const raw = extractRoleName(role);
  if (!raw) return false;

  const normalized = raw.toLowerCase().replace(/[\s_-]+/g, "");
  return (
    normalized === "customer" ||
    normalized === "khachhang" ||
    normalized === "employee" ||
    normalized === "nhanvien"
  );
};

/**
 * Kiểm tra xem người dùng có ít nhất một quyền Admin hay không (từ role đơn hoặc danh sách roles)
 */
export const hasAdminAccess = (
  role: RoleInput,
  roles?: (RoleInput)[] | null
): boolean => {
  if (isSystemAdmin(role)) return true;
  if (Array.isArray(roles) && roles.some((r) => isSystemAdmin(r))) {
    return true;
  }
  return false;
};

/**
 * Tên hiển thị người dùng thân thiện cho role hệ thống:
 * - Tiếng Anh: "Admin" hoặc "Employee"
 * - Tiếng Việt: "Quản trị viên" hoặc "Nhân viên"
 */
export const getRoleDisplayName = (role: RoleInput, isEnglish?: boolean): string => {
  const en = isEnglish ?? useLanguageStore.getState().language === "en";
  if (isSystemAdmin(role)) return en ? "Admin" : "Quản trị viên";
  const name = extractRoleName(role);
  if (!name || isCustomer(role) || name.toLowerCase() === "user") {
    return en ? "Employee" : "Nhân viên";
  }
  const normalized = name.toLowerCase().replace(/[\s_-]+/g, "");
  if (normalized === "host" || normalized.includes("chutri") || normalized.includes("chủtrì")) {
    return en ? "Host" : "Người chủ trì";
  }
  if (normalized === "secretary" || normalized.includes("thuky") || normalized.includes("thưký")) {
    return en ? "Secretary" : "Thư ký";
  }
  if (normalized === "manager" || normalized === "mana" || normalized.includes("quanly") || normalized.includes("quảnlý")) {
    return en ? "Manager" : "Quản lý";
  }
  if (normalized === "participant" || normalized === "member") {
    return en ? "Participant" : "Thành viên";
  }
  return name;
};

/**
 * Tên hiển thị chuẩn hóa cho vai trò trong cuộc họp (Meeting Role):
 * - Tiếng Anh: "Host", "Participant", "Secretary"
 * - Tiếng Việt: "Người chủ trì", "Người tham gia", "Thư ký"
 */
export const getMeetingRoleDisplayName = (role: RoleInput, isEnglish?: boolean): string => {
  const en = isEnglish ?? useLanguageStore.getState().language === "en";
  const raw = extractRoleName(role).toLowerCase().trim();
  if (
    raw === "manager" ||
    raw === "host" ||
    raw.includes("chủ trì") ||
    raw.includes("chu tri") ||
    raw.includes("quản lí") ||
    raw.includes("quản lý")
  ) {
    return en ? "Host" : "Người chủ trì";
  }
  if (raw === "secretary" || raw.includes("thư ký") || raw.includes("thu ky")) {
    return en ? "Secretary" : "Thư ký";
  }
  return en ? "Participant" : "Người tham gia";
};

/**
 * Kiểm tra xem vai trò có phải là Secretary (Thư ký cuộc họp) hay không
 */
export const isSecretary = (role: RoleInput): boolean => {
  if (!role) return false;
  const raw = extractRoleName(role);
  if (!raw) return false;

  const normalized = raw.toLowerCase().replace(/[\s_-]+/g, "");
  return normalized === "secretary" || normalized === "thuky" || normalized === "thưký";
};

/**
 * Kiểm tra xem vai trò có phải là Manager (Quản lý / Chủ trì cuộc họp) hay không
 */
export const isManager = (role: RoleInput): boolean => {
  if (!role) return false;
  const raw = extractRoleName(role);
  if (!raw) return false;

  const normalized = raw.toLowerCase().replace(/[\s_-]+/g, "");
  return (
    normalized === "mana" ||
    normalized === "manager" ||
    normalized === "host" ||
    normalized === "chutri" ||
    normalized === "nguoichutri" ||
    normalized === "ngườichủtrì" ||
    normalized === "quanly" ||
    normalized === "quảnlý" ||
    normalized === "quảnlí" ||
    normalized === "chair" ||
    normalized === "lead" ||
    normalized === "admin" ||
    normalized === "systemadmin"
  );
};

/**
 * Kiểm tra xem người dùng có quyền upload/khởi chạy xử lý bản ghi cuộc họp hay không
 * Quy tắc: Chỉ vai trò Secretary trong cuộc họp mới có quyền upload audio cuộc họp
 */
export const canUploadMeetingInformation = (
  meetingRole: RoleInput,
  userSystemRole?: RoleInput
): boolean => {
  if (isSecretary(meetingRole)) return true;
  if (isSystemAdmin(userSystemRole)) return true;
  return false;
};
