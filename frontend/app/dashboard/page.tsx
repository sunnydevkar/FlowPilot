
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

import { API_BASE_URL } from "@/lib/api-config";

interface AnalyticsData {
  role: string;
  active_workflows: number;
  total_requests: number;
  pending_requests: number;
  approved_requests: number;
  rejected_requests: number;
  in_review_requests: number;
}

interface WorkflowRequest {
  id: number;
  workflow_name: string;
  submitted_by: string;
  title: string;
  status: string;
  submitted_at: string;
}

type BadgeVariant =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

// INDIAN TIME AND GREETING

function getIndianGreeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date())
  );

  if (hour >= 5 && hour < 12) {
    return "Good morning";
  }

  if (hour >= 12 && hour < 17) {
    return "Good afternoon";
  }

  return "Good evening";
}

// INDIAN DATE

function getIndianDate(): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

// DATE FORMATTER

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// BADGE VARIANT

function getBadgeVariant(status: string): BadgeVariant {
  switch (status?.toUpperCase()) {
    case "APPROVED":
      return "success";
    case "REJECTED":
      return "danger";
    case "PENDING":
      return "warning";
    case "IN_REVIEW":
      return "info";
    default:
      return "neutral";
  }
}

// DASHBOARD PAGE

export default function DashboardPage() {
  const [analytics, setAnalytics] =
    useState<AnalyticsData | null>(null);

  const [requests, setRequests] =
    useState<WorkflowRequest[]>([]);

  const [greeting, setGreeting] =
    useState("Good evening");

  const [currentDate, setCurrentDate] =
    useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // UPDATE INDIAN TIME EVERY MINUTE

  useEffect(() => {
    const updateIndianTime = () => {
      setGreeting(getIndianGreeting());
      setCurrentDate(getIndianDate());
    };

    updateIndianTime();

    const interval = setInterval(updateIndianTime, 60000);

    return () => clearInterval(interval);
  }, []);

  // FETCH DASHBOARD DATA

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error(
            "Authentication token not found. Please login again."
          );
        }

        const headers = {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        };

        const analyticsResponse = await fetch(
          `${API_BASE_URL}/workflows/analytics/`,
          { headers }
        );

        if (!analyticsResponse.ok) {
          throw new Error(
            "Unable to fetch dashboard analytics."
          );
        }

        const analyticsData: AnalyticsData =
          await analyticsResponse.json();

        setAnalytics(analyticsData);

        const requestsUrl =
          analyticsData.role === "EMPLOYEE"
            ? `${API_BASE_URL}/workflows/requests/`
            : `${API_BASE_URL}/workflows/manager/inbox/`;

        const requestsResponse = await fetch(requestsUrl, {
          headers,
        });

        if (!requestsResponse.ok) {
          throw new Error(
            "Unable to fetch recent requests."
          );
        }

        const requestsData = await requestsResponse.json();

        setRequests(
          Array.isArray(requestsData)
            ? requestsData
            : requestsData.results || []
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading dashboard."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  // ANALYTICS VALUES

  const totalRequests = analytics?.total_requests ?? 0;
  const pendingRequests = analytics?.pending_requests ?? 0;
  const approvedRequests = analytics?.approved_requests ?? 0;
  const rejectedRequests = analytics?.rejected_requests ?? 0;
  const inReviewRequests = analytics?.in_review_requests ?? 0;
  const activeWorkflows = analytics?.active_workflows ?? 0;

  const isEmployee = analytics?.role === "EMPLOYEE";

  // REQUEST DISTRIBUTION

  const distribution = [
    {
      label: "Approved",
      value: approvedRequests,
      color: "bg-green-500",
    },
    {
      label: "Pending",
      value: pendingRequests,
      color: "bg-yellow-500",
    },
    {
      label: "In Review",
      value: inReviewRequests,
      color: "bg-blue-500",
    },
    {
      label: "Rejected",
      value: rejectedRequests,
      color: "bg-red-500",
    },
  ];

  const getPercentage = (value: number) => {
    if (totalRequests === 0) return 0;

    return Number(
      ((value / totalRequests) * 100).toFixed(1)
    );
  };

  // DASHBOARD UI

  return (
    <DashboardLayout>
      <div className="space-y-8">

        {/* DASHBOARD HEADER */}

        <div>
          <p className="mb-2 text-sm text-[#687386]">
            {currentDate}
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-[#172033]">
            {greeting}
          </h1>

          <p className="mt-2 text-sm text-[#687386]">
            Here is what is happening across your workspace.
          </p>
        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* LOADING */}

        {loading ? (
          <div className="py-12 text-center text-[#687386]">
            Loading dashboard data...
          </div>
        ) : (
          <>

            {/* CREATE REQUEST */}

            {isEmployee && (
              <div>
                <Link
                  href="/requests/create"
                  className="inline-flex items-center rounded-lg bg-[#496DDB] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3D5FC4]"
                >
                  + Create Request
                </Link>
              </div>
            )}

            {/* METRICS */}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

              <Card>
                <p className="text-sm font-medium text-[#687386]">
                  Total Requests
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <h2 className="text-3xl font-bold text-[#172033]">
                    {totalRequests}
                  </h2>
                  <span className="text-2xl">▤</span>
                </div>

                <p className="mt-2 text-xs text-[#687386]">
                  Total submitted requests
                </p>
              </Card>

              <Card>
                <p className="text-sm font-medium text-[#687386]">
                  Pending Approvals
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <h2 className="text-3xl font-bold text-[#172033]">
                    {pendingRequests}
                  </h2>
                  <span className="text-2xl">◷</span>
                </div>

                <p className="mt-2 text-xs text-[#687386]">
                  Awaiting manager review
                </p>
              </Card>

              <Card>
                <p className="text-sm font-medium text-[#687386]">
                  Approved Requests
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <h2 className="text-3xl font-bold text-[#172033]">
                    {approvedRequests}
                  </h2>
                  <span className="text-2xl">✓</span>
                </div>

                <p className="mt-2 text-xs text-[#687386]">
                  Successfully approved
                </p>
              </Card>

              <Card>
                <p className="text-sm font-medium text-[#687386]">
                  Active Workflows
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <h2 className="text-3xl font-bold text-[#172033]">
                    {activeWorkflows}
                  </h2>
                  <span className="text-2xl">⌘</span>
                </div>

                <p className="mt-2 text-xs text-[#687386]">
                  Currently available
                </p>
              </Card>

            </div>

            {/* RECENT REQUESTS */}

            <Card>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[#172033]">
                    {isEmployee
                      ? "My Recent Requests"
                      : "Recent Pending Approvals"}
                  </h2>

                  <p className="mt-1 text-sm text-[#687386]">
                    Latest activity from your workspace
                  </p>
                </div>

                <Link
                  href={isEmployee ? "/requests" : "/approvals"}
                  className="text-sm font-semibold text-[#496DDB] transition hover:text-[#3D5FC4]"
                >
                  View all →
                </Link>
              </div>

              {requests.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#687386]">
                  No requests available.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">

                    <thead>
                      <tr className="border-b border-[#e2e6ed] text-[#687386]">
                        <th className="px-3 py-3 font-semibold">
                          Request
                        </th>

                        <th className="px-3 py-3 font-semibold">
                          Employee
                        </th>

                        <th className="px-3 py-3 font-semibold">
                          Date
                        </th>

                        <th className="px-3 py-3 font-semibold">
                          Status
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {requests.slice(0, 5).map((request) => (
                        <tr
                          key={request.id}
                          className="border-b border-[#e2e6ed] last:border-0 transition hover:bg-[#f8faff]"
                        >
                          <td className="px-3 py-4">
                            <p className="font-semibold text-[#172033]">
                              {request.workflow_name}
                            </p>

                            <p className="mt-1 text-xs text-[#687386]">
                              FP-{String(request.id).padStart(4, "0")}
                            </p>
                          </td>

                          <td className="px-3 py-4 text-[#172033]">
                            {request.submitted_by}
                          </td>

                          <td className="px-3 py-4 text-[#687386]">
                            {formatDate(request.submitted_at)}
                          </td>

                          <td className="px-3 py-4">
                            <Badge
                              variant={getBadgeVariant(request.status)}
                            >
                              {request.status.replace("_", " ")}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>
              )}
            </Card>

            {/* WORKFLOW OVERVIEW */}

            <Card>
              <h2 className="text-lg font-semibold text-[#172033]">
                Workflow Overview
              </h2>

              <p className="mt-1 text-sm text-[#687386]">
                Current request distribution
              </p>

              <div className="mt-6 space-y-5">

                {distribution.map((item) => (
                  <div key={item.label}>

                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-[#172033]">
                        {item.label}
                      </span>

                      <span className="text-[#687386]">
                        {item.value} ({getPercentage(item.value)}%)
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#edf0f5]">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{
                          width: `${getPercentage(item.value)}%`,
                        }}
                      />
                    </div>

                  </div>
                ))}

              </div>

              <div className="mt-6 border-t border-[#e2e6ed] pt-5">
                <p className="text-sm text-[#687386]">
                  Total processed requests
                </p>

                <h2 className="mt-2 text-2xl font-bold text-[#172033]">
                  {totalRequests}
                </h2>
              </div>
            </Card>

          </>
        )}

      </div>
    </DashboardLayout>
  );
}
