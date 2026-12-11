
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "../../lib/api-config";

interface AuthGuardProps {
  children: ReactNode;
}

interface UserProfile {
  role: string;
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    async function verifyAuthentication() {
      const accessToken = localStorage.getItem("access_token");

      if (!accessToken) {
        router.replace("/login");
        return;
      }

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
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          localStorage.removeItem("user_role");

          router.replace("/login");
          return;
        }

        const profile: UserProfile = await response.json();

        if (profile.role) {
          localStorage.setItem(
            "user_role",
            profile.role.toUpperCase()
          );
        }

        setAuthorized(true);
      } catch {
        router.replace("/login");
      }
    }

    verifyAuthentication();
  }, [router]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 text-white">
        Verifying authentication...
      </div>
    );
  }

  return <>{children}</>;
}
