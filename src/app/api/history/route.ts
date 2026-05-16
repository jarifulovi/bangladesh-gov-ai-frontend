const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function buildApiUrl(path: string) {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

function getSessionId(request: Request) {
  return request.headers.get("x-session-id");
}

export async function GET(request: Request) {
  const sessionId = getSessionId(request);
  if (!sessionId) {
    return Response.json({ message: "Missing session." }, { status: 401 });
  }

  const response = await fetch(buildApiUrl("/history/threads"), {
    method: "GET",
    headers: {
      "X-Session-Id": sessionId,
    },
  });

  const responseBody = await response.text();
  return new Response(responseBody, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/json",
    },
  });
}

export async function POST(request: Request) {
  const sessionId = getSessionId(request);
  if (!sessionId) {
    return Response.json({ message: "Missing session." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return Response.json({ message: "Invalid request." }, { status: 400 });
  }

  const response = await fetch(buildApiUrl("/history/threads"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Session-Id": sessionId,
    },
    body: JSON.stringify(body),
  });

  const responseBody = await response.text();
  return new Response(responseBody, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/json",
    },
  });
}
