
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import DashboardLayout from "../../components/layout/DashboardLayout";

import { API_BASE_URL } from "../../lib/api-config";

type Workflow = {
  id: number;
  name: string;
  description: string;
  created_by: string;
  status: "ACTIVE" | "INACTIVE";
  created_at: string;
  updated_at: string;
};

type WorkflowRequest = {
  id: number;
  workflow: number;
  workflow_name: string;
  submitted_by: string;
  title: string;
  status: string;
};

type UserProfile = {
  username: string;
  email: string;
  role: "EMPLOYEE" | "MANAGER" | "ADMIN";
};

function getErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === "object" && data !== null) {
    if ("detail" in data && typeof data.detail === "string") {
      return data.detail;
    }

    return Object.entries(data)
      .map(([field, messages]) => {
        const message = Array.isArray(messages)
          ? messages.join(", ")
          : String(messages);

        return `${field}: ${message}`;
      })
      .join("\n");
  }

  return fallback;
}

function getList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data;

  if (
    typeof data === "object" &&
    data !== null &&
    "results" in data &&
    Array.isArray(data.results)
  ) {
    return data.results;
  }

  return [];
}

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [requestCounts, setRequestCounts] = useState<
    Record<number, number>
  >({});

  const [role, setRole] = useState<UserProfile["role"] | null>(null);

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [requestsLoaded, setRequestsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const isManager = role === "MANAGER" || role === "ADMIN";

  useEffect(() => {
    loadWorkflows();
  }, []);

  async function loadWorkflows() {
    setLoading(true);
    setError("");

    try {
      const accessToken = localStorage.getItem("access_token");

      if (!accessToken) {
        throw new Error("Please login again.");
      }

      const headers = {
        Authorization: `Bearer ${accessToken}`,
      };

      const [workflowResponse, profileResponse, requestResponse] =
        await Promise.all([
          fetch(`${API_BASE_URL}/workflows/`, {
            method: "GET",
            headers,
          }),

          fetch(`${API_BASE_URL}/accounts/profile/`, {
            method: "GET",
            headers,
          }),

          fetch(`${API_BASE_URL}/workflows/requests/`, {
            method: "GET",
            headers,
          }),
        ]);

      const workflowData = await workflowResponse.json();

      if (!workflowResponse.ok) {
        throw new Error(
          getErrorMessage(workflowData, "Failed to load workflows.")
        );
      }

      const profileData = await profileResponse.json();

      if (!profileResponse.ok) {
        throw new Error(
          getErrorMessage(profileData, "Failed to load user profile.")
        );
      }

      setWorkflows(getList<Workflow>(workflowData));
      setRole(profileData.role);

      if (requestResponse.ok) {
        const requestData = await requestResponse.json();

        const requests = getList<WorkflowRequest>(requestData);

        const counts: Record<number, number> = {};

        requests.forEach((request) => {
          counts[request.workflow] =
            (counts[request.workflow] || 0) + 1;
        });

        setRequestCounts(counts);
        setRequestsLoaded(true);
      } else {
        setRequestsLoaded(false);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading workflows."
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredWorkflows = useMemo(() => {
    return workflows.filter((workflow) =>
      `${workflow.name} ${workflow.description}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [workflows, search]);

  const activeCount = workflows.filter(
    (workflow) => workflow.status === "ACTIVE"
  ).length;

  const inactiveCount = workflows.filter(
    (workflow) => workflow.status === "INACTIVE"
  ).length;

  async function createWorkflow(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!newName.trim() || !newDescription.trim()) {
      setActionMessage("Please fill in all fields.");
      return;
    }

    try {
      setSaving(true);
      setActionMessage("");

      const accessToken = localStorage.getItem("access_token");

      if (!accessToken) {
        throw new Error("Please login again.");
      }

      const response = await fetch(`${API_BASE_URL}/workflows/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          name: newName.trim(),
          description: newDescription.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Failed to create workflow.")
        );
      }

      setWorkflows((current) => [...current, data]);

      setNewName("");
      setNewDescription("");
      setShowForm(false);

      setActionMessage("Workflow created successfully.");
    } catch (err) {
      setActionMessage(
        err instanceof Error
          ? err.message
          : "Failed to create workflow."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(workflow: Workflow) {
    const newStatus =
      workflow.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    try {
      setUpdatingId(workflow.id);
      setActionMessage("");

      const accessToken = localStorage.getItem("access_token");

      if (!accessToken) {
        throw new Error("Please login again.");
      }

      const response = await fetch(
        `${API_BASE_URL}/workflows/${workflow.id}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Failed to update workflow.")
        );
      }

      setWorkflows((current) =>
        current.map((item) =>
          item.id === workflow.id ? data : item
        )
      );

      setActionMessage("Workflow status updated successfully.");
    } catch (err) {
      setActionMessage(
        err instanceof Error
          ? err.message
          : "Failed to update workflow."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-[1200px] space-y-6">

        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#687386]">
              WORKSPACE MANAGEMENT
            </p>

            <h2 className="mt-2 text-2xl font-bold text-[#172033]">
              Workflow Management
            </h2>

            <p className="mt-2 text-sm text-[#687386]">
              Create, organize and manage your business workflows.
            </p>
          </div>

          {isManager && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="rounded-lg bg-[#496ddb] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#385ac5]"
            >
              + Create Workflow
            </button>
          )}
        </section>

        {actionMessage && (
          <div className="rounded-lg border border-[#e2e6ed] bg-white px-4 py-3 text-sm text-[#344054] whitespace-pre-line">
            {actionMessage}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 whitespace-pre-line">
            {error}
            <button
              onClick={loadWorkflows}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {showForm && isManager && (
          <section className="rounded-xl border border-[#e2e6ed] bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-[#172033]">
              Create New Workflow
            </h3>

            <form onSubmit={createWorkflow} className="mt-5 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#344054]">
                  Workflow Name
                </label>

                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Enter workflow name"
                  required
                  className="w-full rounded-lg border border-[#e2e6ed] px-4 py-3 text-sm outline-none focus:border-[#496ddb]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#344054]">
                  Description
                </label>

                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe this workflow"
                  rows={3}
                  required
                  className="w-full rounded-lg border border-[#e2e6ed] px-4 py-3 text-sm outline-none focus:border-[#496ddb]"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#496ddb] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#385ac5] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Workflow"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-[#e2e6ed] px-5 py-2.5 text-sm font-semibold text-[#687386] hover:bg-[#f4f6f9]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {!error && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              {
                label: isManager ? "Total Workflows" : "Available Workflows",
                value: workflows.length,
              },
              {
                label: "Active Workflows",
                value: activeCount,
              },
              {
                label: "Inactive Workflows",
                value: inactiveCount,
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
                  {loading ? "..." : item.value}
                </p>
              </div>
            ))}
          </section>
        )}

        <section className="rounded-xl border border-[#e2e6ed] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-[#172033]">
                All Workflows
              </h3>

              <p className="mt-1 text-sm text-[#687386]">
                Manage your available workflow templates.
              </p>
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search workflows..."
              className="w-full rounded-lg border border-[#e2e6ed] px-4 py-2.5 text-sm outline-none focus:border-[#496ddb] sm:w-64"
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-[#687386]">
              Loading workflows...
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredWorkflows.map((workflow) => (
                <article
                  key={workflow.id}
                  className="rounded-xl border border-[#e2e6ed] p-5 transition hover:border-[#b8c7f4] hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="rounded-md bg-[#eaf0ff] px-2.5 py-1 text-xs font-semibold text-[#496ddb]">
                        WORKFLOW
                      </span>

                      <h4 className="mt-4 text-base font-bold text-[#172033]">
                        {workflow.name}
                      </h4>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        workflow.status === "ACTIVE"
                          ? "bg-[#e6f7f1] text-[#159b78]"
                          : "bg-[#fff0f0] text-[#d9535f]"
                      }`}
                    >
                      {workflow.status === "ACTIVE"
                        ? "Active"
                        : "Inactive"}
                    </span>
                  </div>

                  <p className="mt-2 min-h-10 text-sm leading-6 text-[#687386]">
                    {workflow.description}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-[#edf0f5] pt-4">
                    <p className="text-xs text-[#687386]">
                      {requestsLoaded
                        ? `${requestCounts[workflow.id] || 0} your requests`
                        : "Request count unavailable"}
                    </p>

                    {isManager && (
                      <button
                        onClick={() => toggleStatus(workflow)}
                        disabled={updatingId === workflow.id}
                        className="rounded-lg border border-[#e2e6ed] px-3 py-2 text-xs font-semibold text-[#496ddb] transition hover:bg-[#eaf0ff] disabled:opacity-50"
                      >
                        {updatingId === workflow.id
                          ? "Updating..."
                          : workflow.status === "ACTIVE"
                            ? "Deactivate"
                            : "Activate"}
                      </button>
                    )}
                  </div>
                </article>
              ))}

              {filteredWorkflows.length === 0 && (
                <p className="col-span-full py-10 text-center text-sm text-[#687386]">
                  No workflows found.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
