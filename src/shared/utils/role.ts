import type { RoleInfo } from "@/features/auth/types";
import type { UserRole } from "@/shared/types";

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
  return normalized === "customer" || normalized === "khachhang";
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
 * Tên hiển thị người dùng thân thiện cho role
 */
export const getRoleDisplayName = (role: RoleInput): string => {
  if (isSystemAdmin(role)) return "System Admin";
  const name = extractRoleName(role);
  if (!name) return "Người dùng";
  if (name.toLowerCase() === "user") return "Người dùng";
  if (name.toLowerCase() === "customer") return "Khách hàng";
  return name;
};

/**
 * Kiểm tra xem vai trò có phải là Secretary (Thư ký cuộc họp) hay không
 */
export const isSecretary = (role: RoleInput): boolean => {
  if (!role) return false;
  const raw = extractRoleName(role);
  if (!raw) return false;

  const normalized = raw.toLowerCase().replace(/[\s_-]+/g, "");
  return normalized === "secretary" || normalized === "thuky";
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
    normalized === "manager" ||
    normalized === "host" ||
    normalized === "chutri" ||
    normalized === "quanly" ||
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
export const canUploadMeetingRecord = (
  meetingRole: RoleInput,
  userSystemRole?: RoleInput
): boolean => {
  if (isSecretary(meetingRole)) return true;
  if (isSystemAdmin(userSystemRole)) return true;
  return false;
};
