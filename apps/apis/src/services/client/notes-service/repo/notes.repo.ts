import { Notes, NotesFolder } from "../../../../schema/notes/notes.Schema.js";

export class ClientNotesRepo {
	static async findAllFoldersWithFiles() {
		const folders = await NotesFolder.find().sort({ createdAt: -1 }).lean();
		if (folders.length === 0) return [];

		const files = await Notes.find({
			folderName: { $in: folders.map((folder) => folder._id) },
		})
			.select("folderName pdfLink createdAt updatedAt")
			.sort({ createdAt: -1 })
			.lean();

		const filesByFolder = new Map<string, typeof files>();
		for (const file of files) {
			const folderId = String(file.folderName);
			const folderFiles = filesByFolder.get(folderId) ?? [];
			folderFiles.push(file);
			filesByFolder.set(folderId, folderFiles);
		}

		return folders.map((folder) => ({
			...folder,
			files: filesByFolder.get(String(folder._id)) ?? [],
		}));
	}

	static async findFolderWithFiles(id: string) {
		const folder = await NotesFolder.findById(id).lean();
		if (!folder) return null;

		const files = await Notes.find({ folderName: folder._id })
			.select("folderName pdfLink createdAt updatedAt")
			.sort({ createdAt: -1 })
			.lean();
		return { ...folder, files };
	}
}
