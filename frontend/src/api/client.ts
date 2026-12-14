import type { PlayerAmbiguousDetail } from "@/types/player";
import { isPlayerAmbiguousDetail } from "@/types/player";

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public ambiguous?: PlayerAmbiguousDetail,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function parseErrorDetail(detail: unknown): { message: string; ambiguous?: PlayerAmbiguousDetail } {
  if (isPlayerAmbiguousDetail(detail)) {
    return { message: detail.message, ambiguous: detail };
  }
  if (typeof detail === "string") {
    return { message: detail };
  }
  if (Array.isArray(detail)) {
    return { message: JSON.stringify(detail) };
  }
  return { message: "요청 처리 중 오류가 발생했습니다." };
}

export async function getJson<T>(path: string): Promise<T> {
  const url = `${baseUrl}${path}`;
  const res = await fetch(url);
  if (!res.ok) {
    let message = res.statusText;
    let ambiguous: PlayerAmbiguousDetail | undefined;
    try {
      const body = (await res.json()) as { detail?: unknown };
      if (body.detail !== undefined) {
        const parsed = parseErrorDetail(body.detail);
        message = parsed.message;
        ambiguous = parsed.ambiguous;
      }
    } catch {
      /* ignore */
    }
    throw new ApiError(message || `HTTP ${res.status}`, res.status, ambiguous);
  }
  return res.json() as Promise<T>;
}