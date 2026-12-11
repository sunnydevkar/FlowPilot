
"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "../../components/layout/DashboardLayout";

import { API_BASE_URL } from "../../lib/api-config";

type Request = {
  id: number;
  workflow: number;
  workflow_name: string;
  submitted_by: string;
  title: string;
  description: string;
  status: "APPROVED" | "PENDING" | "REJECTED" | "IN_REVIEW";
  reviewed_by: string | null;
  review_comment: string | null;
  submitted_at: string;
  updated_at: string;
};

export default function RequestsPage() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadRequests() {
      try {
        const accessToken = localStorage.getItem("access_token");

        if (!accessToken) {
          throw new Error("Please login again.");
        }

        const response = await fetch(
          `${API_BASE_URL}/workflows/requests/`,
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
            data.detail || "Failed to load requests."
          );
        }

        const requestList = Array.isArray(data)
          ? data
          : data.results || [];

        setRequests(requestList);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load requests."
        );
      } finally {
        setLoading(false);
      }
    }

    loadRequests();
  }, []);

  const getDisplayStatus = (status: string) => {
    const statusMap: Record<string, string> = {
      APPROVED: "Approved",
      PENDING: "Pending",
      REJECTED: "Rejected",
      IN_REVIEW: "In Review",
    };

    return statusMap[status] || status;
  };

  const statusStyles: Record<string, string> = {
    APPROVED: "bg-[#e6f7f1] text-[#159b78]",
    PENDING: "bg-[#fff4df] text-[#a66b13]",
    REJECTED: "bg-[#fff0f0] text-[#d9535f]",
    IN_REVIEW: "bg-[#eaf0ff] text-[#496ddb]",
  };

  const filteredRequests =
    filter === "All"
      ? requests
      : requests.filter(
          (request) => request.status === filter
        );

  const approvedCount = requests.filter(
    (request) => request.status === "APPROVED"
  ).length;

  const pendingCount = requests.filter(
    (request) => request.status === "PENDING"
  ).length;

  const rejectedCount = requests.filter(
    (request) => request.status === "REJECTED"
  ).length;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-[1200px] space-y-6">

        {/* PAGE HEADER */}

        <div>
          <p className="text-sm font-medium text-[#687386]">
            EMPLOYEE WORKSPACE
          </p>

          <h2 className="mt-2 text-2xl font-bold text-[#172033]">
            My Requests
          </h2>

          <p className="mt-2 text-sm text-[#687386]">
            Track and manage your submitted requests.
          </p>
        </div>

        {/* REQUEST STATISTICS */}

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

          {[
            {
              label: "Total Requests",
              value: requests.length,
            },
            {
              label: "Pending",
              value: pendingCount,
            },
            {
              label: "Approved",
              value: approvedCount,
            },
            {
              label: "Rejected",
              value: rejectedCount,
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
            </div>

          ))}

        </div>

        {/* REQUEST HISTORY */}

        <section className="rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-sm sm:p-6">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>
              <h3 className="text-base font-bold text-[#172033]">
                Request History
              </h3>

              <p className="mt-1 text-xs text-[#687386]">
                View all your submitted requests
              </p>
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-lg border border-[#e2e6ed] bg-white px-3 py-2 text-sm text-[#344054] outline-none focus:border-[#496ddb]"
            >
              <option value="All">All Requests</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="REJECTED">Rejected</option>
            </select>

          </div>

          <div className="mt-5 space-y-3">

            {loading ? (

              <p className="py-10 text-center text-sm text-[#687386]">
                Loading your requests...
              </p>

            ) : error ? (

              <p className="rounded-lg bg-red-50 p-4 text-center text-sm text-red-600">
                {error}
              </p>

            ) : filteredRequests.length === 0 ? (

              <p className="py-10 text-center text-sm text-[#687386]">
                No requests found.
              </p>

            ) : (

              filteredRequests.map((request) => (

                <article
                  key={request.id}
                  className="rounded-xl border border-[#edf0f5] p-4 transition hover:bg-[#f8f9fc]"
                >

                  <div className="flex flex-wrap items-start justify-between gap-4">

                    <div className="min-w-[200px] flex-1">

                      <h4 className="text-sm font-semibold text-[#172033]">
                        {request.workflow_name}
                      </h4>

                      <p className="mt-1 text-xs text-[#687386]">
                        FP-{String(request.id).padStart(4, "0")}
                      </p>

                      <p className="mt-2 text-sm text-[#687386]">
                        {request.title}
                      </p>

                      <p className="mt-2 text-xs leading-5 text-[#98a2b3]">
                        {request.description}
                      </p>

                    </div>

                    <div className="flex items-center gap-4">

                      <span className="text-xs text-[#687386]">
                        {request.submitted_at
                          ? new Date(
                              request.submitted_at
                            ).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "Not available"}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          statusStyles[request.status] ||
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {getDisplayStatus(request.status)}
                      </span>

                    </div>

                  </div>

                  {/* MANAGER REVIEW COMMENT */}

                  {request.review_comment && (

                    <div className="mt-4 rounded-lg border border-[#dce8ff] bg-[#f5f8ff] p-4">

                      <p className="text-xs font-semibold text-[#496ddb]">
                        Manager Review Comment
                      </p>

                      <p className="mt-2 text-sm leading-6 text-[#344054]">
                        {request.review_comment}
                      </p>

                      {request.reviewed_by && (
                        <p className="mt-2 text-xs text-[#98a2b3]">
                          Reviewed by: {request.reviewed_by}
                        </p>
                      )}

                    </div>

                  )}

                </article>

              ))

            )}

          </div>

        </section>

      </div>
    </DashboardLayout>
  );
}
