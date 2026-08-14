export async function apiFetch<T = unknown>(
  url: string,
  init?: RequestInit
): Promise<{ ok: boolean; data: T; status: number }> {
  const res = await fetch(url, {
    ...init,
    headers:
      init?.body && !(init.body instanceof FormData)
        ? { "Content-Type": "application/json", ...init.headers }
        : init?.headers,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data, status: res.status };
}
