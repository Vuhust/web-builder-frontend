import { AppNav } from "@/components/layout/AppNav";
import { AdminAuthGate } from "@/features/auth/AdminAuthGate";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminAuthGate>
      <AppNav />
      {children}
    </AdminAuthGate>
  );
}
