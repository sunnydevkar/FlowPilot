
"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { API_BASE_URL } from "../../lib/api-config";



type MonthlyItem = {
  month: string;
  requests: number;
};

type WorkflowItem = {
  name: string;
  requests: number;
};

type AnalyticsData = {
  role: string;
  active_workflows: number;
  total_requests: number;
  pending_requests: number;
  approved_requests: number;
  rejected_requests: number;
  in_review_requests: number;
  approval_rate: number;
  monthly_data: MonthlyItem[];
  workflow_data: WorkflowItem[];
};

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const accessToken = localStorage.getItem("access_token");

        if (!accessToken) {
          throw new Error("Please login again.");
        }

        const response = await fetch(
          `${API_BASE_URL}/workflows/analytics/`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Failed to load analytics."
          );
        }

        setAnalytics(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[400px] items-center justify-center">
          <p className="text-sm font-medium text-[#687386]">
            Loading analytics...
          </p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !analytics) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-[1200px] rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="font-semibold text-red-600">
            Unable to load analytics
          </p>
          <p className="mt-2 text-sm text-red-500">
            {error || "Analytics data is unavailable."}
          </p>
        </div>
      </DashboardLayout>
    );
  }

  const statusData = [
    {
      label: "Approved",
      value: analytics.approved_requests,
      color: "bg-[#159b78]",
    },
    {
      label: "Pending",
      value: analytics.pending_requests,
      color: "bg-[#c58a32]",
    },
    {
      label: "In Review",
      value: analytics.in_review_requests,
      color: "bg-[#496ddb]",
    },
    {
      label: "Rejected",
      value: analytics.rejected_requests,
      color: "bg-[#d9535f]",
    },
  ];

  const monthlyData = analytics.monthly_data || [];

  const workflowData = analytics.workflow_data || [];

  const maxRequests = Math.max(
    1,
    ...monthlyData.map((item) => item.requests)
  );

  const maxWorkflowRequests = Math.max(
    1,
    ...workflowData.map((item) => item.requests)
  );

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-[1200px] space-y-6">

        {/* PAGE HEADER */}

        <section>
          <p className="text-sm font-medium text-[#687386]">
            PERFORMANCE INSIGHTS
          </p>

          <h2 className="mt-2 text-2xl font-bold text-[#172033]">
            Analytics Overview
          </h2>

          <p className="mt-2 text-sm text-[#687386]">
            Monitor workflow activity and approval performance.
          </p>
        </section>

        {/* ANALYTICS CARDS */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {[
            {
              label: "Total Requests",
              value: analytics.total_requests,
              description: "All submitted requests",
            },
            {
              label: "Approval Rate",
              value: `${analytics.approval_rate}%`,
              description: "Based on total requests",
            },
            {
              label: "Pending Requests",
              value: analytics.pending_requests,
              description: "Awaiting review",
            },
            {
              label: "Active Workflows",
              value: analytics.active_workflows,
              description: "Currently operational",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-[#687386]">
                {item.label}
              </p>

              <p className="mt-3 text-3xl font-bold text-[#172033]">
                {item.value}
              </p>

              <p className="mt-3 text-xs font-medium text-[#159b78]">
                {item.description}
              </p>
            </div>
          ))}

        </section>

        {/* MONTHLY AND STATUS ANALYTICS */}

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">

          {/* MONTHLY REQUESTS */}

          <div className="rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-sm sm:p-6">

            <h3 className="text-base font-bold text-[#172033]">
              Monthly Requests
            </h3>

            <p className="mt-1 text-xs text-[#687386]">
              Actual request activity over the last six months
            </p>

            <div className="mt-8 flex h-64 items-end justify-around gap-3 border-b border-l border-[#e2e6ed] px-3 pb-2 pt-4">

              {monthlyData.map((item, index) => (
                <div
                  key={`${item.month}-${index}`}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >

                  <span className="text-xs font-semibold text-[#687386]">
                    {item.requests}
                  </span>

                  <div
                    className="w-full max-w-12 rounded-t-lg bg-[#496ddb] transition-all hover:bg-[#385ac5]"
                    style={{
                      height: `${(item.requests / maxRequests) * 75}%`,
                    }}
                  />

                  <span className="text-xs text-[#687386]">
                    {item.month}
                  </span>

                </div>
              ))}

              {monthlyData.length === 0 && (
                <p className="mb-20 text-sm text-[#98a2b3]">
                  No monthly data available.
                </p>
              )}

            </div>
          </div>

          {/* REQUEST DISTRIBUTION */}

          <div className="rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-sm sm:p-6">

            <h3 className="text-base font-bold text-[#172033]">
              Request Distribution
            </h3>

            <p className="mt-1 text-xs text-[#687386]">
              Breakdown by request status
            </p>

            <div className="mt-8 space-y-6">

              {statusData.map((item) => {

                const percent =
                  analytics.total_requests > 0
                    ? (item.value / analytics.total_requests) * 100
                    : 0;

                return (
                  <div key={item.label}>

                    <div className="mb-2 flex items-center justify-between">

                      <span className="text-sm text-[#344054]">
                        {item.label}
                      </span>

                      <span className="text-sm font-semibold text-[#172033]">
                        {item.value} ({percent.toFixed(1)}%)
                      </span>

                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#edf0f5]">

                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{
                          width: `${percent}%`,
                        }}
                      />

                    </div>

                  </div>
                );
              })}

            </div>

            <div className="mt-8 rounded-xl bg-[#f4f6f9] p-4">

              <p className="text-xs text-[#687386]">
                Total requests
              </p>

              <p className="mt-1 text-2xl font-bold text-[#172033]">
                {analytics.total_requests}
              </p>

            </div>

          </div>

        </section>

        {/* WORKFLOW PERFORMANCE */}

        <section className="rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-sm sm:p-6">

          <h3 className="text-base font-bold text-[#172033]">
            Workflow Performance
          </h3>

          <p className="mt-1 text-xs text-[#687386]">
            Actual requests handled by individual workflows
          </p>

          <div className="mt-7 space-y-6">

            {workflowData.map((item) => (

              <div key={item.name}>

                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">

                  <span className="text-sm font-medium text-[#344054]">
                    {item.name || "Unnamed Workflow"}
                  </span>

                  <span className="text-sm font-semibold text-[#172033]">
                    {item.requests} requests
                  </span>

                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-[#edf0f5]">

                  <div
                    className="h-full rounded-full bg-[#496ddb] transition-all"
                    style={{
                      width: `${(item.requests / maxWorkflowRequests) * 100}%`,
                    }}
                  />

                </div>

              </div>

            ))}

            {workflowData.length === 0 && (
              <p className="text-sm text-[#98a2b3]">
                No workflow request data available.
              </p>
            )}

          </div>

        </section>

        {/* DATA SOURCE */}

        <p className="text-center text-xs text-[#98a2b3]">
          Analytics data is retrieved from your FlowPilot database.
        </p>

      </div>
    </DashboardLayout>
  );
}
