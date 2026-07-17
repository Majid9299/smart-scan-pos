import type { Role, UserStatus } from "./adminApi";

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "مدير أعلى",
  admin: "مدير عام",
  support: "دعم / تشغيل",
  external: "طرف خارجي",
  viewer: "عميل / مستخدم نهائي",
};

export const STATUS_LABELS: Record<UserStatus, string> = {
  active: "نشط",
  suspended: "مجمّد مؤقتاً",
  pending_review: "قيد المراجعة",
  banned: "محظور",
};

export const STATUS_COLORS: Record<UserStatus, string> = {
  active: "ok",
  suspended: "warn",
  pending_review: "warn",
  banned: "danger",
};
