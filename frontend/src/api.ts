const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

function getToken(): string | null {
  return localStorage.getItem("token");
}

async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.body instanceof URLSearchParams
      ? { "Content-Type": "application/x-www-form-urlencoded" }
      : options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(body.detail || `Request failed: ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  register: (payload: {
    email: string;
    full_name: string;
    password: string;
    role: string;
    institution?: string;
  }) => request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  login: async (email: string, password: string) => {
    const body = new URLSearchParams({ username: email, password });
    const data = await request("/auth/login", { method: "POST", body });
    localStorage.setItem("token", data.access_token);
    return data;
  },

  me: () => request("/auth/me"),
  listUsers: () => request("/auth/users"),

  logout: () => localStorage.removeItem("token"),

  listCurricula: () => request("/curricula/"),
  getCurriculum: (id: string) => request(`/curricula/${id}`),
  generateCurriculum: (payload: any) =>
    request("/curricula/generate", { method: "POST", body: JSON.stringify(payload) }),
  updateCurriculum: (id: string, payload: { title?: string; institution?: string; status?: string }) =>
    request(`/curricula/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  runReview: (payload: any) => request("/review/", { method: "POST", body: JSON.stringify(payload) }),
  listReviews: (curriculumId: string) => request(`/review/${curriculumId}`),

  submitFeedback: (payload: any) =>
    request("/feedback/", { method: "POST", body: JSON.stringify(payload) }),
  listFeedback: (curriculumId: string) => request(`/feedback/${curriculumId}`),

  listStandards: () => request("/standards/"),
  uploadStandard: (formData: FormData) =>
    request("/standards/upload", { method: "POST", body: formData }),
  listDescriptors: (documentId: string) => request(`/standards/${documentId}/descriptors`),
};

export { getToken };
