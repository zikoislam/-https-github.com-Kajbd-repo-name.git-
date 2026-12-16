export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  error: { code?: string; message: string } | null;
  meta?: { requestId?: string; timestamp?: string };
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("kaajbd_token");
}

export function setAuthSession(token: string, user: { id: string; role: string; isVip?: boolean; phone?: string }) {
  if (typeof window === "undefined") return;
  localStorage.setItem("kaajbd_token", token);
  localStorage.setItem("kaajbd_user", JSON.stringify(user));
}

export function getAuthUser(): { id: string; role: string; isVip?: boolean; phone?: string } | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("kaajbd_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("kaajbd_token");
  localStorage.removeItem("kaajbd_user");
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`/api/v1${path}`, {
    ...options,
    headers,
  });

  const json = await res.json().catch(() => ({
    success: false,
    data: null,
    error: { message: `HTTP ${res.status} Error` },
  }));

  if (res.status === 401 && typeof window !== "undefined") {
    clearAuthSession();
  }

  return json as ApiResponse<T>;
}
