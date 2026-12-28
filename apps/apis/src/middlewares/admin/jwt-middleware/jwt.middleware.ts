import type { MiddlewareHandler } from "hono";
import { ENV } from "../../../env/env.js";
import { JWT } from "../../../utils/jwt/jwt.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getAuthenticatedAdminPayload(
  authorization: string | undefined,
): Record<string, unknown> | null {
  if (!authorization?.startsWith("Bearer ")) return null;

  try {
    const payload: unknown = new JWT({}, ENV.JWT_SECRET).verify(
      authorization.slice(7).trim(),
    );
    if (
      !isRecord(payload) ||
      typeof payload.email !== "string" ||
      !payload.email ||
      typeof payload.sub === "string" ||
      (payload.role !== undefined && payload.role !== "admin")
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function getAuthenticatedAdminEmail(
  authorization: string | undefined,
): string | null {
  const email = getAuthenticatedAdminPayload(authorization)?.email;
  return typeof email === "string" ? email : null;
}

export class jwtMiddleware {
  static adminAuth: MiddlewareHandler = async (c, next) => {
    const decoded = getAuthenticatedAdminPayload(c.req.header("Authorization"));
    if (!decoded) {
      c.status(401);
      return c.json({ message: "Unauthorized: Invalid or expired admin token" });
    }

    c.set("user", decoded);
    await next();
  };
}
