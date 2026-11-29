import type { Context } from "hono";
import mongoose from "mongoose";
import { DB_CONNECT } from "../../../../database/db.js";
import { ENV } from "../../../../env/env.js";
import { VideoRepo, type VideoFolderInput } from "../repos/video.repo.js";

function parseVideoFolderInput(
	body: unknown,
	requireFolderName: boolean,
): { data: Partial<VideoFolderInput>; error?: string } {
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return { data: {}, error: "Request body must be an object" };
	}

	const source = body as Record<string, unknown>;
	const data: Partial<VideoFolderInput> = {};
	let hasField = false;

	if ("folderName" in source) {
		if (typeof source.folderName !== "string" || !source.folderName.trim()) {
			return { data, error: "Folder name must be a non-empty string" };
		}
		data.folderName = source.folderName.trim();
		hasField = true;
	} else if (requireFolderName) {
		return { data, error: "Folder name is required" };
	}

	if ("isSubFolder" in source) {
		if (typeof source.isSubFolder !== "boolean") {
			return { data, error: "isSubFolder must be a boolean" };
		}
		data.isSubFolder = source.isSubFolder;
		hasField = true;
	}

	for (const field of ["subFolderName", "content"] as const) {
		if (field in source) {
			if (typeof source[field] !== "string") {
				return { data, error: `${field} must be a string` };
			}
			data[field] = source[field];
			hasField = true;
		}
	}

	if (!hasField) {
		return { data, error: "At least one supported field is required" };
	}

	return { data };
}

function respondWithRepoResult(
	c: Context,
	response: Awaited<ReturnType<typeof VideoRepo.findById>>,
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

	console.error("Video folder request failed", error);
	c.status(500);
	return c.json({ message: "Internal server error" });
}

export class VideoController {
	static async create(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const { data, error } = parseVideoFolderInput(await c.req.json(), true);
			if (error) {
				c.status(400);
				return c.json({ message: error });
			}
			if (typeof data.folderName !== "string") {
				c.status(400);
				return c.json({ message: "Folder name is required" });
			}

			const response = await VideoRepo.create({
				...data,
				folderName: data.folderName,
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
			const response = await VideoRepo.findAll();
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
			if (!id || !mongoose.isValidObjectId(id)) {
				c.status(400);
				return c.json({ message: "A valid video folder id is required" });
			}

			return respondWithRepoResult(c, await VideoRepo.findById(id));
		} catch (error) {
			return respondWithServerError(c, error);
		}
	}

	static async update(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const id = c.req.param("id");
			if (!id || !mongoose.isValidObjectId(id)) {
				c.status(400);
				return c.json({ message: "A valid video folder id is required" });
			}

			const { data, error } = parseVideoFolderInput(await c.req.json(), false);
			if (error) {
				c.status(400);
				return c.json({ message: error });
			}

			return respondWithRepoResult(c, await VideoRepo.update(id, data));
		} catch (error) {
			return respondWithServerError(c, error);
		}
	}

	static async delete(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const id = c.req.param("id");
			if (!id || !mongoose.isValidObjectId(id)) {
				c.status(400);
				return c.json({ message: "A valid video folder id is required" });
			}

			return respondWithRepoResult(c, await VideoRepo.delete(id));
		} catch (error) {
			return respondWithServerError(c, error);
		}
	}
}
