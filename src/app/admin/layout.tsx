import type { Metadata } from "next";
import { AdminToastProvider } from "@/components/admin/admin-toast";

export const metadata: Metadata = {
  title: "Jaisy Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function AdminRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AdminToastProvider>{children}</AdminToastProvider>;
}
