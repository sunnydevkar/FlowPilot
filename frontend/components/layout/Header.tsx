
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { logoutUser } from "../../lib/api";
import { API_BASE_URL } from "../../lib/api-config";

type UserProfile = {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  department: string;
  phone: string;
};

const pageDetails: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Overview",
    subtitle: "Monitor your workspace and workflow activity.",
  },
  "/workflows": {
    title: "Workflows",
    subtitle: "Create and manage your business workflows.",
  },
  "/requests": {
    title: "My Requests",
    subtitle: "Track the status of your submitted requests.",
  },
  "/approvals": {
    title: "Approvals",
    subtitle: "Review and manage pending approval requests.",
  },
  "/analytics": {
    title: "Analytics",
    subtitle: "Understand your workflow performance.",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Manage your workspace preferences.",
  },
};

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();

  const [loggingOut, setLoggingOut] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    async function fetchProfile() {
      const accessToken = localStorage.getItem("access_token");

      if (!accessToken) return;

      try {
        const response = await fetch(
          `${API_BASE_URL}/accounts/profile/`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to fetch profile.");
        }

        const data: UserProfile = await response.json();
        setProfile(data);
      } catch (error) {
        console.error("Profile fetch error:", error);
      }
    }

    fetchProfile();
  }, []);

  const currentPage = pageDetails[pathname] ?? {
    title: "Workspace",
    subtitle: "Welcome to your FlowPilot workspace.",
  };

  const displayName = profile
    ? `${profile.first_name} ${profile.last_name}`.trim() ||
      profile.username
    : "Loading...";

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logoutUser();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      router.replace("/login");
    }
  }

  return (
    <header className="flex min-h-[88px] items-center justify-between gap-4 border-b border-[#e2e6ed] bg-white px-5 sm:px-8">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#172033]">
          {currentPage.title}
        </h1>

        <p className="mt-1 text-xs text-[#687386] sm:text-sm">
          {currentPage.subtitle}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-[#172033]">
            {displayName}
          </p>

          <p className="text-xs text-[#687386]">
            {profile?.email ?? "Loading profile..."}
          </p>
        </div>

        <Avatar name={displayName} size="md" />

        <button
          onClick={handleLogout}
          disabled={loggingOut}
         className="rounded-lg bg-[#496DDB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3D5FC4] disabled:opacity-50"
        >
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
    </header>
  );
}
