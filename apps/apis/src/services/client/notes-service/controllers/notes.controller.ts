import type { Context } from "hono";
import mongoose from "mongoose";
import { DB_CONNECT } from "../../../../database/db.js";
import { ENV } from "../../../../env/env.js";
import { ClientNotesRepo } from "../repo/notes.repo.js";

function handleError(c: Context, error: unknown) {
	console.error("Could not load client notes", error);
	c.status(500);
	return c.json({ message: "Could not load notes" });
}

export class ClientNotesController {
	static async findAll(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const folders = await ClientNotesRepo.findAllFoldersWithFiles();
			c.status(200);
			return c.json({ message: "Notes found", data: folders });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async find(c: Context) {
		const id = c.req.param("id");
		if (!id || !mongoose.isValidObjectId(id)) {
			c.status(400);
			return c.json({ message: "A valid notes folder id is required" });
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const folder = await ClientNotesRepo.findFolderWithFiles(id);
			if (!folder) {
				c.status(404);
				return c.json({ message: "Notes folder not found" });
			}
			c.status(200);
			return c.json({ message: "Notes folder found", data: folder });
		} catch (error) {
			return handleError(c, error);
		}
	}
}
