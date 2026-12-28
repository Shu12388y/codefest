import type { Context } from "hono";
import mongoose from "mongoose";
import { DB_CONNECT } from "../../../../database/db.js";
import { ENV } from "../../../../env/env.js";
import { NotesRepo, type NotesFolderInput } from "../repo/notes.repo.js";
import { uploadFilesToImageKit } from "../../../../utils/imageKit/imageKit.js";

const MAX_PDF_SIZE = 10 * 1024 * 1024;
const MAX_PDF_COUNT = 10;

class NotesRequestError extends Error {
	constructor(
		message: string,
		readonly statusCode: 400 | 413 | 415 = 400,
	) {
		super(message);
	}
}

class ImageKitUploadError extends Error {
	constructor(readonly originalError: unknown) {
		super("PDF upload failed");
	}
}

async function readJsonBody(c: Context): Promise<unknown> {
	try {
		return await c.req.json();
	} catch {
		throw new NotesRequestError("Invalid JSON request body");
	}
}

function parseFolderInput(
	body: unknown,
	requireFolderName: boolean,
): { data: Partial<NotesFolderInput>; error?: string } {
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return { data: {}, error: "Request body must be an object" };
	}

	const source = body as Record<string, unknown>;
	const data: Partial<NotesFolderInput> = {};

	if ("folderName" in source) {
		if (typeof source.folderName !== "string" || !source.folderName.trim()) {
			return { data, error: "Folder name must be a non-empty string" };
		}
		data.folderName = source.folderName.trim();
	} else if (requireFolderName) {
		return { data, error: "Folder name is required" };
	}

	if ("hasFolder" in source) {
		if (typeof source.hasFolder === "boolean") {
			data.hasFolder = source.hasFolder;
		} else if (source.hasFolder === "true" || source.hasFolder === "false") {
			data.hasFolder = source.hasFolder === "true";
		} else {
			return { data, error: "hasFolder must be a boolean" };
		}
	}

	if ("subfolderName" in source) {
		if (typeof source.subfolderName !== "string") {
			return { data, error: "subfolderName must be a string" };
		}
		data.subfolderName = source.subfolderName.trim();
	}

	if (!requireFolderName && Object.keys(data).length === 0) {
		return { data, error: "At least one folder field is required" };
	}

	return { data };
}

async function readPdfFiles(
	c: Context,
	allowMultiple: boolean,
): Promise<File[]> {
	const contentType = c.req.header("content-type") ?? "";
	if (!contentType.toLowerCase().includes("multipart/form-data")) {
		throw new NotesRequestError(
			"Upload PDF files as multipart form data in the pdf field",
			415,
		);
	}

	const contentLength = Number(c.req.header("content-length"));
	if (
		Number.isFinite(contentLength) &&
		contentLength > MAX_PDF_SIZE * MAX_PDF_COUNT + 64 * 1024
	) {
		throw new NotesRequestError(
			`Upload no more than ${MAX_PDF_COUNT} PDFs of 10 MB or less per request`,
			413,
		);
	}

	let formData: FormData;
	try {
		formData = await c.req.raw.formData();
	} catch {
		throw new NotesRequestError("Could not read the multipart form data");
	}

	const values = formData.getAll("pdf");
	if (values.length === 0) {
		throw new NotesRequestError("At least one PDF file is required in the pdf field");
	}
	if (!allowMultiple && values.length !== 1) {
		throw new NotesRequestError("Upload one PDF file when replacing a file");
	}
	if (values.length > MAX_PDF_COUNT) {
		throw new NotesRequestError(`Upload no more than ${MAX_PDF_COUNT} PDFs at a time`, 413);
	}
	if (values.some((value) => !(value instanceof File))) {
		throw new NotesRequestError("The pdf field must contain files");
	}

	return values as File[];
}

async function validatePdf(file: File): Promise<Buffer> {
	if (file.size === 0) throw new NotesRequestError("The uploaded PDF is empty");
	if (file.size > MAX_PDF_SIZE) {
		throw new NotesRequestError("PDF files must be 10 MB or smaller", 413);
	}
	if (!file.name.toLowerCase().endsWith(".pdf")) {
		throw new NotesRequestError("The uploaded file must have a .pdf extension");
	}
	if (file.type && file.type.toLowerCase() !== "application/pdf") {
		throw new NotesRequestError("The uploaded file must be a PDF");
	}

	const buffer = Buffer.from(await file.arrayBuffer());
	if (buffer.subarray(0, 1024).indexOf("%PDF-") < 0) {
		throw new NotesRequestError("The uploaded file is not a valid PDF");
	}
	return buffer;
}

async function uploadPdf(file: File, buffer: Buffer): Promise<string> {
	const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
	try {
		const uploaded = await uploadFilesToImageKit(buffer, {
			fileName,
			folder: "/codefest/notes",
		});
		const result = Array.isArray(uploaded) ? uploaded[0] : uploaded;
		if (!result?.url) throw new Error("ImageKit did not return a PDF URL");
		return result.url;
	} catch (error) {
		throw new ImageKitUploadError(error);
	}
}

function handleError(c: Context, error: unknown) {
	if (error instanceof NotesRequestError) {
		c.status(error.statusCode);
		return c.json({ message: error.message });
	}
	if (error instanceof ImageKitUploadError) {
		console.error("Could not upload notes PDF to ImageKit", error.originalError);
		c.status(502);
		return c.json({ message: "PDF upload failed. Check the file and try again." });
	}

	console.error("Notes request failed", error);
	c.status(500);
	return c.json({ message: "Internal server error" });
}

export class NotesController {
	static async createFolder(c: Context) {
		let body: unknown;
		try {
			body = await readJsonBody(c);
		} catch (error) {
			return handleError(c, error);
		}

		const { data, error } = parseFolderInput(body, true);
		if (error || typeof data.folderName !== "string") {
			c.status(400);
			return c.json({ message: error ?? "Folder name is required" });
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const folder = await NotesRepo.createFolder({
				...data,
				folderName: data.folderName,
			});
			c.status(201);
			return c.json({ message: "Notes folder created", data: folder });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async findAllFolders(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const folders = await NotesRepo.findAllFolders();
			c.status(200);
			return c.json({ message: "Notes folders found", data: folders });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async updateFolder(c: Context) {
		const id = c.req.param("id");
		if (!id || !mongoose.isValidObjectId(id)) {
			c.status(400);
			return c.json({ message: "A valid notes folder id is required" });
		}

		let body: unknown;
		try {
			body = await readJsonBody(c);
		} catch (error) {
			return handleError(c, error);
		}
		const { data, error } = parseFolderInput(body, false);
		if (error) {
			c.status(400);
			return c.json({ message: error });
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const folder = await NotesRepo.updateFolder(id, data);
			if (!folder) {
				c.status(404);
				return c.json({ message: "Notes folder not found" });
			}
			c.status(200);
			return c.json({ message: "Notes folder updated", data: folder });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async deleteFolder(c: Context) {
		const id = c.req.param("id");
		if (!id || !mongoose.isValidObjectId(id)) {
			c.status(400);
			return c.json({ message: "A valid notes folder id is required" });
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const folder = await NotesRepo.findFolderById(id);
			if (!folder) {
				c.status(404);
				return c.json({ message: "Notes folder not found" });
			}
			const fileCount = await NotesRepo.countFilesInFolder(id);
			if (fileCount > 0) {
				c.status(409);
				return c.json({
					message: `Delete the ${fileCount} file${fileCount === 1 ? "" : "s"} in this folder before deleting it`,
				});
			}

			await NotesRepo.deleteFolder(id);
			c.status(200);
			return c.json({ message: "Notes folder deleted", data: folder });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async findAllFiles(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const files = await NotesRepo.findAllFiles();
			c.status(200);
			return c.json({ message: "Notes files found", data: files });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async findFilesInFolder(c: Context) {
		const folderId = c.req.param("folderId");
		if (!folderId || !mongoose.isValidObjectId(folderId)) {
			c.status(400);
			return c.json({ message: "A valid notes folder id is required" });
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const folder = await NotesRepo.findFolderById(folderId);
			if (!folder) {
				c.status(404);
				return c.json({ message: "Notes folder not found" });
			}
			const files = await NotesRepo.findFilesByFolderId(folderId);
			c.status(200);
			return c.json({ message: "Notes files found", data: files });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async uploadFiles(c: Context) {
		const folderId = c.req.param("folderId");
		if (!folderId || !mongoose.isValidObjectId(folderId)) {
			c.status(400);
			return c.json({ message: "A valid notes folder id is required" });
		}

		let files: File[];
		try {
			files = await readPdfFiles(c, true);
		} catch (error) {
			return handleError(c, error);
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const folder = await NotesRepo.findFolderById(folderId);
			if (!folder) {
				c.status(404);
				return c.json({ message: "Notes folder not found" });
			}

			const buffers = await Promise.all(files.map(validatePdf));
			const pdfLinks = await Promise.all(
				files.map((file, index) => uploadPdf(file, buffers[index])),
			);
			const notes = await NotesRepo.createFiles(
				pdfLinks.map((pdfLink) => ({ folderName: folderId, pdfLink })),
			);
			c.status(201);
			return c.json({ message: "PDF files uploaded", data: notes });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async findFile(c: Context) {
		const id = c.req.param("id");
		if (!id || !mongoose.isValidObjectId(id)) {
			c.status(400);
			return c.json({ message: "A valid notes file id is required" });
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const file = await NotesRepo.findFileById(id);
			if (!file) {
				c.status(404);
				return c.json({ message: "Notes file not found" });
			}
			c.status(200);
			return c.json({ message: "Notes file found", data: file });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async replaceFile(c: Context) {
		const id = c.req.param("id");
		if (!id || !mongoose.isValidObjectId(id)) {
			c.status(400);
			return c.json({ message: "A valid notes file id is required" });
		}

		let files: File[];
		try {
			files = await readPdfFiles(c, false);
		} catch (error) {
			return handleError(c, error);
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const existingFile = await NotesRepo.findFileById(id);
			if (!existingFile) {
				c.status(404);
				return c.json({ message: "Notes file not found" });
			}
			const buffer = await validatePdf(files[0]);
			const pdfLink = await uploadPdf(files[0], buffer);
			const file = await NotesRepo.updateFile(id, pdfLink);
			if (!file) {
				c.status(404);
				return c.json({ message: "Notes file not found" });
			}
			c.status(200);
			return c.json({ message: "PDF replaced", data: file });
		} catch (error) {
			return handleError(c, error);
		}
	}

	static async deleteFile(c: Context) {
		const id = c.req.param("id");
		if (!id || !mongoose.isValidObjectId(id)) {
			c.status(400);
			return c.json({ message: "A valid notes file id is required" });
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const file = await NotesRepo.deleteFile(id);
			if (!file) {
				c.status(404);
				return c.json({ message: "Notes file not found" });
			}
			c.status(200);
			return c.json({ message: "Notes file deleted", data: file });
		} catch (error) {
			return handleError(c, error);
		}
	}
}
