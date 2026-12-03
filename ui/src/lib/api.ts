export interface Citation {
  citation_id: number;
  filename: string;
  source_uri?: string | null;
  page?: string | null;
  score?: number | null;
  excerpt?: string | null;
}

export interface ChatResponse {
  session_id: string;
  answer: string;
  citations: Citation[];
  latency_ms: number;
  agent_id: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

function authHeaders(idToken?: string): Record<string, string> {
  if (!idToken) return {};
  return { Authorization: `Bearer ${idToken}` };
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = String(body.detail);
    } catch {
      // keep generic error
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function sendChatMessage(
  message: string,
  sessionId: string | null,
  idToken?: string
): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(idToken),
    },
    body: JSON.stringify({ message, session_id: sessionId }),
  });
  return handleJson<ChatResponse>(res);
}
