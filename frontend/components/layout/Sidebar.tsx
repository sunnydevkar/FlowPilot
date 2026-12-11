
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  {
    section: "WORKSPACE",
    items: [
      { name: "Overview", href: "/dashboard", icon: "\u25C9" },
      { name: "Workflows", href: "/workflows", icon: "\u2318" },
      { name: "My Requests", href: "/requests", icon: "\u25A4" },
      { name: "Approvals", href: "/approvals", icon: "\u2713" },
    ],
  },
  {
    section: "MANAGEMENT",
    items: [
      { name: "Analytics", href: "/analytics", icon: "\u25A5" },
      { name: "Settings", href: "/settings", icon: "\u2699" },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [userRole, setUserRole] = useState<string | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const role = localStorage.getItem("user_role");
    setUserRole(role?.toUpperCase() || null);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const canAccessApprovals =
    userRole === "MANAGER" || userRole === "ADMIN";

  return (
    <aside className="flex min-h-screen w-[250px] shrink-0 flex-col bg-[#172033] px-4 py-6 text-white">
      <Link href="/dashboard" className="mb-10 flex items-center gap-3 px-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#496ddb] text-lg font-bold shadow-[0_4px_0_#304fa8]">
          F
        </div>
        <span className="text-xl font-bold tracking-tight">
          FlowPilot
        </span>
      </Link>

      <nav className="flex-1 space-y-8">
        {navigation.map((group) => {
          const visibleItems = group.items.filter((item) => {
            if (item.href === "/approvals") {
              return canAccessApprovals;
            }

            return true;
          });

          return (
            <div key={group.section}>
              <p className="mb-3 px-3 text-[10px] font-semibold tracking-[0.16em] text-[#8792a8]">
                {group.section}
              </p>

              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const active = pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                        active
                          ? "bg-[#496ddb] text-white shadow-[0_4px_12px_rgba(73,109,219,0.25)]"
                          : "text-[#c0c8d7] hover:translate-x-1 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="w-5 text-center text-base">
                        {item.icon}
                      </span>
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
        <p className="text-sm font-semibold">
          FlowPilot Workspace
        </p>
        <p className="mt-1 text-xs text-[#aab4c5]">
          Workflow management
        </p>
      </div>
    </aside>
  );
}
