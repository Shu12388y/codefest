import mongoose from "mongoose";
import type { MiddlewareHandler } from "hono";
import { ENV } from "../../env/env.js";
import { JWT } from "../../utils/jwt/jwt.js";

export type ClientUserRouteEnv = {
	Variables: {
		clientUserId: string;
	};
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getAuthenticatedClientUserId(
	authorization: string | undefined,
): string | null {
	if (!authorization?.startsWith("Bearer ")) return null;

	try {
		const payload: unknown = new JWT({}, ENV.JWT_SECRET).verify(
			authorization.slice(7).trim(),
		);
		if (
			!isRecord(payload) ||
			(payload.role !== undefined && payload.role !== "client") ||
			typeof payload.sub !== "string" ||
			!mongoose.isValidObjectId(payload.sub)
		) {
			return null;
		}
		return payload.sub;
	} catch {
		return null;
	}
}

export const requireClientUserAuth: MiddlewareHandler<ClientUserRouteEnv> = async (
	c,
	next,
) => {
	const userId = getAuthenticatedClientUserId(c.req.header("Authorization"));
	if (!userId) {
		c.status(401);
		return c.json({ message: "Unauthorized" });
	}

	c.set("clientUserId", userId);
	await next();
};
