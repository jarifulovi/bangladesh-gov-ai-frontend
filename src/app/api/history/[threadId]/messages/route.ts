const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export async function GET(request: Request, { params }: any) {
  const sessionId = request.headers.get("x-session-id");
  if (!sessionId) {
    return Response.json({ message: "Missing session" }, { status: 401 });
  }

  const { threadId } = await params;

  const res = await fetch(
    `${API_BASE_URL}/history/threads/${threadId}/messages`,
    {
      headers: {
        "X-Session-Id": sessionId,
      },
    }
  );

  const data = await res.text();

  return new Response(data, {
    status: res.status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}