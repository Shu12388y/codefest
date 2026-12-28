import { Notes, NotesFolder } from "../../../../schema/notes/notes.Schema.js";

export type NotesFolderInput = {
	folderName: string;
	hasFolder?: boolean;
	subfolderName?: string;
};

export type NotesFileInput = {
	folderName: string;
	pdfLink: string;
};

export class NotesRepo {
	static async createFolder(input: NotesFolderInput) {
		return NotesFolder.create(input);
	}

	static async findAllFolders() {
		return NotesFolder.find().sort({ createdAt: -1 });
	}

	static async findFolderById(id: string) {
		return NotesFolder.findById(id);
	}

	static async updateFolder(id: string, input: Partial<NotesFolderInput>) {
		return NotesFolder.findByIdAndUpdate(id, input, {
			returnDocument: "after",
			runValidators: true,
		});
	}

	static async countFilesInFolder(folderId: string) {
		return Notes.countDocuments({ folderName: folderId });
	}

	static async deleteFolder(id: string) {
		return NotesFolder.findByIdAndDelete(id);
	}

	static async createFiles(files: NotesFileInput[]) {
		return Notes.insertMany(files);
	}

	static async findAllFiles() {
		return Notes.find()
			.populate("folderName")
			.sort({ createdAt: -1 });
	}

	static async findFilesByFolderId(folderId: string) {
		return Notes.find({ folderName: folderId }).sort({ createdAt: -1 });
	}

	static async findFileById(id: string) {
		return Notes.findById(id).populate("folderName");
	}

	static async updateFile(id: string, pdfLink: string) {
		return Notes.findByIdAndUpdate(
			id,
			{ pdfLink },
			{ returnDocument: "after", runValidators: true },
		).populate("folderName");
	}

	static async deleteFile(id: string) {
		return Notes.findByIdAndDelete(id).populate("folderName");
	}
}
