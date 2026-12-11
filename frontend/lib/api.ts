
import { API_BASE_URL } from "./api-config";

// ==================================================
// LOGIN
// ==================================================

export async function loginUser(username: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/accounts/login/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail || "Login failed. Please check your credentials."
    );
  }

  return data;
}

// ==================================================
// LOGOUT
// ==================================================

export async function logoutUser() {
  const accessToken = localStorage.getItem("access_token");
  const refreshToken = localStorage.getItem("refresh_token");

  if (!accessToken || !refreshToken) {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/accounts/logout/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!response.ok) {
      throw new Error("Backend logout failed.");
    }
  } finally {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
  }
}

// ==================================================
// REGISTER
// ==================================================

export async function registerUser(formData: {
  username: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  department: string;
  phone: string;
}) {
  const response = await fetch(`${API_BASE_URL}/accounts/register/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(formData),
  });

  const data = await response.json();

  if (!response.ok) {
    const errorMessage =
      typeof data === "object"
        ? Object.entries(data)
            .map(([field, messages]) => {
              const message = Array.isArray(messages)
                ? messages.join(", ")
                : String(messages);

              return `${field}: ${message}`;
            })
            .join("\n")
        : "Registration failed.";

    throw new Error(errorMessage);
  }

  return data;
}

// ==================================================
// UPDATE PROFILE
// ==================================================

export async function updateUserProfile(profileData: {
  first_name: string;
  last_name: string;
  department: string;
  phone: string;
}) {
  const accessToken = localStorage.getItem("access_token");

  if (!accessToken) {
    throw new Error("Please login again.");
  }

  const response = await fetch(`${API_BASE_URL}/accounts/profile/update/`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(profileData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      typeof data === "object"
        ? Object.entries(data)
            .map(([field, messages]) => {
              const message = Array.isArray(messages)
                ? messages.join(", ")
                : String(messages);

              return `${field}: ${message}`;
            })
            .join("\n")
        : "Profile update failed."
    );
  }

  return data;
}

// ==================================================
// CHANGE PASSWORD
// ==================================================

export async function changeUserPassword(passwordData: {
  current_password: string;
  new_password: string;
  confirm_password: string;
}) {
  const accessToken = localStorage.getItem("access_token");

  if (!accessToken) {
    throw new Error("Please login again.");
  }

  const response = await fetch(
    `${API_BASE_URL}/accounts/change-password/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(passwordData),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const errorMessage =
      typeof data === "object"
        ? Object.entries(data)
            .map(([field, messages]) => {
              const message = Array.isArray(messages)
                ? messages.join(", ")
                : String(messages);

              return `${field}: ${message}`;
            })
            .join("\n")
        : "Password change failed.";

    throw new Error(errorMessage);
  }

  return data;
}

// ==================================================
// GET WORKFLOWS
// ==================================================

export async function getWorkflows() {
  const accessToken = localStorage.getItem("access_token");

  if (!accessToken) {
    throw new Error("Please login again.");
  }

  const response = await fetch(`${API_BASE_URL}/workflows/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Failed to load workflows.");
  }

  return data;
}

// ==================================================
// CREATE WORKFLOW REQUEST
// ==================================================

export async function createWorkflowRequest(requestData: {
  workflow: number;
  title: string;
  description: string;
}) {
  const accessToken = localStorage.getItem("access_token");

  if (!accessToken) {
    throw new Error("Please login again.");
  }

  const response = await fetch(
    `${API_BASE_URL}/workflows/requests/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(requestData),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const errorMessage =
      typeof data === "object"
        ? Object.entries(data)
            .map(([field, messages]) => {
              const message = Array.isArray(messages)
                ? messages.join(", ")
                : String(messages);

              return `${field}: ${message}`;
            })
            .join("\n")
        : "Request submission failed.";

    throw new Error(errorMessage);
  }

  return data;
}

// ==================================================
// GET MANAGER INBOX
// ==================================================

export async function getManagerInbox() {
  const accessToken = localStorage.getItem("access_token");

  if (!accessToken) {
    throw new Error("Please login again.");
  }

  const response = await fetch(
    `${API_BASE_URL}/workflows/manager/inbox/`,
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
      data.detail || "Failed to load manager inbox."
    );
  }

  return data;
}

// ==================================================
// REVIEW WORKFLOW REQUEST WITH MANAGER COMMENT
// ==================================================

export async function reviewWorkflowRequest(
  requestId: number,
  status: "APPROVED" | "REJECTED",
  review_comment: string = ""
) {
  const accessToken = localStorage.getItem("access_token");

  if (!accessToken) {
    throw new Error("Please login again.");
  }

  const response = await fetch(
    `${API_BASE_URL}/workflows/requests/${requestId}/review/`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        status: status,
        review_comment: review_comment.trim(),
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const errorMessage =
      typeof data === "object"
        ? Object.entries(data)
            .map(([field, messages]) => {
              const message = Array.isArray(messages)
                ? messages.join(", ")
                : String(messages);

              return `${field}: ${message}`;
            })
            .join("\n")
        : "Request review failed.";

    throw new Error(errorMessage);
  }

  return data;
}
