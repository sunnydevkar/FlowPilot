
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "../../components/layout/DashboardLayout";
import {
  getManagerInbox,
  reviewWorkflowRequest,
} from "@/lib/api";

type Approval = {
  id: number;
  workflow: number;
  workflow_name: string;
  submitted_by: string;
  title: string;
  description: string;
  status: string;
  reviewed_by: string | null;
  review_comment: string | null;
  submitted_at: string;
  updated_at: string;
};

export default function ApprovalsPage() {
  const router = useRouter();

  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [comments, setComments] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    async function loadApprovals() {
      const role = localStorage.getItem("user_role")?.toUpperCase();

      if (role !== "MANAGER" && role !== "ADMIN") {
        router.replace("/dashboard");
        return;
      }

      try {
        const data = await getManagerInbox();

        const approvalList = Array.isArray(data)
          ? data
          : data.results || [];

        setApprovals(approvalList);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load approvals."
        );
      } finally {
        setLoading(false);
      }
    }

    loadApprovals();
  }, [router]);

  function handleCommentChange(id: number, value: string) {
    setComments((current) => ({
      ...current,
      [id]: value,
    }));
  }

  async function handleReview(
    id: number,
    status: "APPROVED" | "REJECTED"
  ) {
    const action = status === "APPROVED" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this request?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(id);
      setError("");

      await reviewWorkflowRequest(
        id,
        status,
        comments[id] || ""
      );

      setApprovals((current) =>
        current.filter((approval) => approval.id !== id)
      );

      setComments((current) => {
        const updated = { ...current };
        delete updated[id];
        return updated;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to review request."
      );
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-[1200px] space-y-6">

        {/* PAGE HEADER */}

        <div>
          <p className="text-sm text-[#687386]">
            MANAGER WORKSPACE
          </p>

          <h2 className="mt-2 text-2xl font-bold text-[#172033]">
            Pending Approvals
          </h2>

          <p className="mt-2 text-sm text-[#687386]">
            Review employee requests and provide feedback.
          </p>
        </div>

        {/* SUMMARY CARDS */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

          <div className="rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-sm">
            <p className="text-sm text-[#687386]">
              Awaiting review
            </p>

            <p className="mt-2 text-3xl font-bold text-[#172033]">
              {approvals.length}
            </p>
          </div>

          <div className="rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-sm">
            <p className="text-sm text-[#687386]">
              Review status
            </p>

            <p className="mt-2 text-lg font-semibold text-[#c58a32]">
              {approvals.length > 0
                ? "Action required"
                : "All caught up"}
            </p>
          </div>

        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* LOADING */}

        {loading ? (
          <div className="rounded-xl border border-[#e2e6ed] bg-white p-10 text-center text-sm text-[#687386]">
            Loading pending approvals...
          </div>
        ) : approvals.length === 0 ? (

          /* EMPTY STATE */

          <div className="rounded-xl border border-[#e2e6ed] bg-white p-10 text-center">
            <h3 className="text-lg font-semibold text-[#172033]">
              All caught up!
            </h3>

            <p className="mt-2 text-sm text-[#687386]">
              There are no pending requests to review.
            </p>
          </div>

        ) : (

          /* APPROVAL REQUESTS */

          <section className="space-y-4">

            {approvals.map((approval) => (

              <article
                key={approval.id}
                className="rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-sm sm:p-6"
              >

                {/* REQUEST HEADER */}

                <div className="flex flex-wrap items-start justify-between gap-3">

                  <div>
                    <h3 className="text-lg font-semibold text-[#172033]">
                      {approval.workflow_name}
                    </h3>

                    <p className="mt-1 text-xs text-[#98a2b3]">
                      Request #{approval.id}
                    </p>
                  </div>

                  <span className="rounded-full bg-[#fff4df] px-3 py-1 text-xs font-semibold text-[#a66b13]">
                    {approval.status}
                  </span>

                </div>

                {/* REQUEST DETAILS */}

                <div className="mt-5 grid grid-cols-1 gap-4 border-y border-[#edf0f5] py-4 sm:grid-cols-2">

                  <div>
                    <p className="text-xs text-[#98a2b3]">
                      Employee
                    </p>

                    <p className="mt-1 text-sm font-medium text-[#344054]">
                      {approval.submitted_by}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#98a2b3]">
                      Submitted date
                    </p>

                    <p className="mt-1 text-sm font-medium text-[#344054]">
                      {approval.submitted_at
                        ? new Date(
                            approval.submitted_at
                          ).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "Not available"}
                    </p>
                  </div>

                </div>

                {/* REQUEST DESCRIPTION */}

                <h4 className="mt-4 text-sm font-semibold text-[#344054]">
                  {approval.title}
                </h4>

                <p className="mt-2 text-sm leading-6 text-[#687386]">
                  {approval.description}
                </p>

                {/* REVIEW COMMENT */}

                <div className="mt-6">

                  <label
                    htmlFor={`comment-${approval.id}`}
                    className="mb-2 block text-sm font-semibold text-[#344054]"
                  >
                    Manager Review Comment
                  </label>

                  <textarea
                    id={`comment-${approval.id}`}
                    value={comments[approval.id] || ""}
                    onChange={(e) =>
                      handleCommentChange(
                        approval.id,
                        e.target.value
                      )
                    }
                    placeholder="Write your approval comment or rejection reason..."
                    rows={3}
                    disabled={processingId !== null}
                    className="w-full resize-y rounded-lg border border-[#dce1e9] bg-white px-4 py-3 text-sm text-[#344054] outline-none transition placeholder:text-[#a0a8b5] focus:border-[#159b78] focus:ring-2 focus:ring-[#159b78]/10 disabled:bg-gray-100"
                  />

                  <p className="mt-1 text-xs text-[#98a2b3]">
                  Optional: This comment will be included in the employee&apos;s email notification.
                  </p>

                </div>

                {/* ACTION BUTTONS */}

                <div className="mt-5 flex flex-wrap justify-end gap-3">

                  <button
                    type="button"
                    disabled={processingId !== null}
                    onClick={() =>
                      handleReview(approval.id, "REJECTED")
                    }
                    className="rounded-lg border border-[#d9535f] px-5 py-2.5 text-sm font-semibold text-[#d9535f] transition hover:bg-[#fff0f0] disabled:opacity-50"
                  >
                    {processingId === approval.id
                      ? "Processing..."
                      : "Reject"}
                  </button>

                  <button
                    type="button"
                    disabled={processingId !== null}
                    onClick={() =>
                      handleReview(approval.id, "APPROVED")
                    }
                    className="rounded-lg bg-[#159b78] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_0_#10785d] transition hover:bg-[#128767] disabled:opacity-50"
                  >
                    {processingId === approval.id
                      ? "Processing..."
                      : "Approve"}
                  </button>

                </div>

              </article>

            ))}

          </section>

        )}

      </div>
    </DashboardLayout>
  );
}