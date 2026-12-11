
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import {
  getWorkflows,
  createWorkflowRequest,
} from "@/lib/api";

type Workflow = {
  id: number;
  name: string;
  description: string;
  status: string;
};

export default function CreateRequestPage() {
  const router = useRouter();

  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [workflow, setWorkflow] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadWorkflows() {
      try {
        const data = await getWorkflows();

        const workflowList = Array.isArray(data)
          ? data
          : data.results || [];

        const activeWorkflows = workflowList.filter(
          (item: Workflow) => item.status === "ACTIVE"
        );

        setWorkflows(activeWorkflows);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load workflows."
        );
      } finally {
        setLoading(false);
      }
    }

    loadWorkflows();
  }, []);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setError("");

    if (!workflow) {
      setError("Please select a workflow.");
      return;
    }

    try {
      setSubmitting(true);

      await createWorkflowRequest({
        workflow: Number(workflow),
        title,
        description,
      });

      alert("Request submitted successfully!");

      router.push("/requests");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Request submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-[900px] space-y-6">
        <div>
          <p className="text-sm font-medium text-[#687386]">
            EMPLOYEE WORKSPACE
          </p>

          <h2 className="mt-2 text-2xl font-bold text-[#172033]">
            Create New Request
          </h2>

          <p className="mt-2 text-sm text-[#687386]">
            Submit a new request for manager approval.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-[#e2e6ed] bg-white p-6 shadow-sm"
        >
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#344054]">
              Select Workflow
            </label>

            <select
              value={workflow}
              onChange={(e) => setWorkflow(e.target.value)}
              required
              disabled={loading || workflows.length === 0}
              className="w-full rounded-lg border border-[#e2e6ed] bg-white px-4 py-3 text-sm outline-none focus:border-[#496ddb]"
            >
              <option value="">
                {loading
                  ? "Loading workflows..."
                  : workflows.length === 0
                    ? "No active workflows available"
                    : "Select a workflow"}
              </option>

              {workflows.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#344054]">
              Request Title
            </label>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter request title"
              required
              className="w-full rounded-lg border border-[#e2e6ed] px-4 py-3 text-sm outline-none focus:border-[#496ddb]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#344054]">
              Description
            </label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain why you need this request..."
              required
              rows={5}
              className="w-full resize-none rounded-lg border border-[#e2e6ed] px-4 py-3 text-sm outline-none focus:border-[#496ddb]"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="rounded-lg border border-[#e2e6ed] px-5 py-2.5 text-sm font-semibold text-[#344054] hover:bg-[#f4f6f9]"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || loading || workflows.length === 0}
              className="rounded-lg bg-[#496ddb] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#385ac5] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}