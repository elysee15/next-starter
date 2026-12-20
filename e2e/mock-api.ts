// In-memory fake of the backend API for local dev and E2E. Not for production.
const port = Number(process.env.MOCK_API_PORT ?? 4010);

const CORS = {
  "Access-Control-Allow-Origin": process.env.MOCK_API_ORIGIN ?? "http://localhost:3000",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
};

const DEMO = { email: "demo@example.com", password: "password" };
const user = { id: "user-1", email: DEMO.email, displayName: "Demo" };
const accessTokens = new Set<string>();
const refreshTokens = new Set<string>();

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });
const unauthorized = (code = "unauthorized") => json({ code }, 401);

function issueSession() {
  const accessToken = `access-${crypto.randomUUID()}`;
  const refreshToken = `refresh-${crypto.randomUUID()}`;
  accessTokens.add(accessToken);
  refreshTokens.add(refreshToken);
  return { accessToken, refreshToken, expiresIn: 300, refreshExpiresIn: 86_400, user };
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const bearer = (req: Request) =>
  req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1] ?? "";

async function route(req: Request): Promise<Response> {
  const { pathname } = new URL(req.url);
  const key = `${req.method} ${pathname}`;
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

  if (key === "POST /auth/login") {
    const { email, password } = await readJson(req);
    if (email !== DEMO.email || password !== DEMO.password)
      return unauthorized("invalid_credentials");
    return json(issueSession());
  }
  if (key === "POST /auth/refresh") {
    const { refreshToken } = await readJson(req);
    if (typeof refreshToken !== "string" || !refreshTokens.delete(refreshToken))
      return unauthorized();
    return json(issueSession());
  }
  if (key === "POST /auth/logout") {
    const { refreshToken } = await readJson(req);
    if (typeof refreshToken === "string") refreshTokens.delete(refreshToken);
    accessTokens.delete(bearer(req));
    return new Response(null, { status: 204, headers: CORS });
  }
  if (pathname === "/me") {
    if (!accessTokens.has(bearer(req))) return unauthorized();
    if (req.method === "GET") return json(user);
    if (req.method === "PATCH") {
      const { displayName } = await readJson(req);
      if (typeof displayName !== "string" || !displayName.trim())
        return json({ code: "validation_error" }, 422);
      user.displayName = displayName.trim();
      return json(user);
    }
  }
  return json({ code: "not_found" }, 404);
}

Bun.serve({ port, fetch: route });
process.stdout.write(`mock api on http://localhost:${port}\n`);
