import type { Context } from "hono";
import mongoose from "mongoose";
import { DB_CONNECT } from "../../../../database/db.js";
import { ENV } from "../../../../env/env.js";
import {
	PyqTestRepo,
	type PyqTestInput,
} from "../repos/pyqTest.repo.js";

const stringFields = ["description", "testType", "price", "metaTag"] as const;

function parsePyqTestInput(
	body: unknown,
	requireName: boolean,
): { data: Partial<PyqTestInput>; error?: string } {
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return { data: {}, error: "Request body must be an object" };
	}

	const source = body as Record<string, unknown>;
	const data: Partial<PyqTestInput> = {};
	let hasField = false;

	if ("name" in source) {
		if (typeof source.name !== "string" || !source.name.trim()) {
			return { data, error: "Name must be a non-empty string" };
		}
		data.name = source.name.trim();
		hasField = true;
	} else if (requireName) {
		return { data, error: "Name is required" };
	}

	for (const field of stringFields) {
		if (field in source) {
			if (typeof source[field] !== "string") {
				return { data, error: `${field} must be a string` };
			}
			data[field] = source[field];
			hasField = true;
		}
	}

	if ("isActive" in source) {
		if (typeof source.isActive !== "boolean") {
			return { data, error: "isActive must be a boolean" };
		}
		data.isActive = source.isActive;
		hasField = true;
	}

	if ("questions" in source) {
		if (
			typeof source.questions !== "string" ||
			!mongoose.isValidObjectId(source.questions)
		) {
			return { data, error: "questions must be a valid ObjectId" };
		}
		data.questions = new mongoose.Types.ObjectId(source.questions);
		hasField = true;
	}

	if (!hasField) {
		return { data, error: "At least one supported field is required" };
	}

	return { data };
}

function respondWithRepoResult(
	c: Context,
	response: Awaited<ReturnType<typeof PyqTestRepo.findById>>,
) {
	if (response.statusCode === -1) {
		c.status(404);
		return c.json({ message: response.message });
	}

	c.status(200);
	return c.json({ message: response.message, data: response.data });
}

function respondWithServerError(c: Context, error: unknown) {
	if (error instanceof SyntaxError) {
		c.status(400);
		return c.json({ message: "Invalid JSON request body" });
	}

	console.error(error);
	c.status(500);
	return c.json({ message: "Internal server error" });
}

export class PyqTestController {
	static async create(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const { data, error } = parsePyqTestInput(await c.req.json(), true);
			if (error) {
				c.status(400);
				return c.json({ message: error });
			}

			if (typeof data.name !== "string") {
				c.status(400);
				return c.json({ message: "Name is required" });
			}

			const response = await PyqTestRepo.create({
				...data,
				name: data.name,
			});
			c.status(201);
			return c.json({ message: response.message, data: response.data });
		} catch (error) {
			return respondWithServerError(c, error);
		}
	}

	static async findAll(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const response = await PyqTestRepo.findAll();
			c.status(200);
			return c.json({ message: response.message, data: response.data });
		} catch (error) {
			return respondWithServerError(c, error);
		}
	}

	static async find(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const id = c.req.param("id");
			if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
				c.status(400);
				return c.json({ message: "A valid PYQ test id is required" });
			}

			return respondWithRepoResult(c, await PyqTestRepo.findById(id));
		} catch (error) {
			return respondWithServerError(c, error);
		}
	}

	static async update(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const id = c.req.param("id");
			if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
				c.status(400);
				return c.json({ message: "A valid PYQ test id is required" });
			}

			const { data, error } = parsePyqTestInput(await c.req.json(), false);
			if (error) {
				c.status(400);
				return c.json({ message: error });
			}

			return respondWithRepoResult(
				c,
				await PyqTestRepo.update(id, data),
			);
		} catch (error) {
			return respondWithServerError(c, error);
		}
	}

	static async delete(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const id = c.req.param("id");
			if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
				c.status(400);
				return c.json({ message: "A valid PYQ test id is required" });
			}

			return respondWithRepoResult(c, await PyqTestRepo.delete(id));
		} catch (error) {
			return respondWithServerError(c, error);
		}
	}
}
