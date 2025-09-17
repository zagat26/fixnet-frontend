// src/api.ts
import { API_BASE } from "./config";

async function j<T>(r: Response): Promise<T> {
  if (!r.ok) {
    const txt = await r.text().catch(() => "");
    throw new Error(`${r.status} ${r.statusText} ${txt}`.trim());
  }
  return r.json() as Promise<T>;
}

export function getCenters() {
  return fetch(`${API_BASE}/api/service-centers/`, { cache: "no-store" }).then(j);
}

export function createRequest(body: any) {
  return fetch(`${API_BASE}/api/repair-requests/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(j);
}

export function fetchRequestById(id: string) {
  return fetch(`${API_BASE}/api/repair-requests/${encodeURIComponent(id)}/`, {
    cache: "no-store",
  }).then(j);
}

export function createSupportMessage(body: { repair_request: string; text: string }) {
  return fetch(`${API_BASE}/api/support-messages/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(j);
}
