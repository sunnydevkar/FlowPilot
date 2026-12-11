
import type { ReactNode } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import AuthGuard from "@/components/auth/AuthGuard";

type DashboardLayoutProps = {
  children: ReactNode;
};

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-[#f4f6f9]">
        <div className="hidden shrink-0 lg:block">
          <Sidebar />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <Header />

          <main className="w-full flex-1 p-5 sm:p-8">
            {children}
          </main>

          <footer className="border-t border-[#e2e6ed] px-5 py-4 text-center text-xs text-[#687386] sm:px-8">
            © 2026 FlowPilot. All rights reserved.
          </footer>
        </div>
      </div>
    </AuthGuard>
  );
}
