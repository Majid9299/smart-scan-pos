"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { clearSession, getCurrentUser, getToken, type AdminUser } from "@/lib/adminApi";
import { ROLE_LABELS } from "@/lib/adminLabels";

const NAV = [
  { href: "/admin", label: "لوحة التحكم", roles: ["super_admin", "admin", "support"] },
  { href: "/admin/users", label: "المستخدمون", roles: ["super_admin", "admin"] },
  { href: "/admin/shops", label: "المحلات", roles: ["super_admin", "admin", "support"] },
  { href: "/admin/products", label: "المنتجات", roles: ["super_admin", "admin", "support"] },
  { href: "/admin/wallet", label: "محفظة قلم", roles: ["super_admin", "admin"] },
  { href: "/admin/whatsapp", label: "واتساب OTP", roles: ["super_admin", "admin"] },
  { href: "/admin/audit", label: "سجل الأنشطة", roles: ["super_admin", "admin"] },
  { href: "/admin/settings", label: "الإعدادات", roles: ["super_admin", "admin", "support"] },
];

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AdminUser | null | undefined>(undefined);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/admin/login");
      return;
    }
    setUser(getCurrentUser());
  }, [router]);

  if (user === undefined) return null;
  if (user === null) return null;

  function logout() {
    clearSession();
    router.replace("/admin/login");
  }

  return (
    <div className="adminShell">
      <aside className="adminSidebar">
        <div className="adminBrand">
          أدمن قلم
          <span>Smart Scan POS</span>
        </div>
        {NAV.filter((item) => item.roles.includes(user.role)).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`adminNavLink ${pathname === item.href ? "active" : ""}`}
          >
            {item.label}
          </Link>
        ))}
        <Link href="/unit" className="adminNavLink adminNavLinkOut">
          ↗ صفحة المستخدم
        </Link>
        <div className="adminSidebarFooter">
          <div>{user.full_name}</div>
          <div>{ROLE_LABELS[user.role]}</div>
          <button onClick={logout}>تسجيل الخروج</button>
        </div>
      </aside>
      <div className="adminMain">{children}</div>
    </div>
  );
}
