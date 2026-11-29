import { ResponseHelper } from "../../../../helpers/Response.js";
import { VideoFolder } from "../../../../schema/videos-folder/videoFolder.model.js";

export interface VideoFolderInput {
	folderName: string;
	isSubFolder?: boolean;
	subFolderName?: string;
	content?: string;
}

export class VideoRepo {
	static async create(input: VideoFolderInput) {
		const data = await VideoFolder.create(input);
		return new ResponseHelper(1, "Video folder created", data).response();
	}

	static async findAll() {
		const data = await VideoFolder.find().sort({ createdAt: -1 });
		return new ResponseHelper(1, "Video folders found", data).response();
	}

	static async findById(id: string) {
		const data = await VideoFolder.findById(id);
		if (!data) {
			return new ResponseHelper(-1, "Video folder not found").response();
		}

		return new ResponseHelper(1, "Video folder found", data).response();
	}

	static async update(id: string, input: Partial<VideoFolderInput>) {
		const existing = await VideoFolder.findById(id);
		if (!existing) {
			return new ResponseHelper(-1, "Video folder not found").response();
		}

		if (
			!existing.isSubFolder &&
			input.folderName !== undefined &&
			input.folderName !== existing.folderName
		) {
			await VideoFolder.updateMany(
				{
					$or: [
						{ _id: existing._id },
						{ isSubFolder: true, folderName: existing.folderName },
					],
				},
				{ $set: { folderName: input.folderName } },
			);
		}

		const data = await VideoFolder.findByIdAndUpdate(id, input, {
			returnDocument: "after",
			runValidators: true,
		});
		if (!data) {
			return new ResponseHelper(-1, "Video folder not found").response();
		}

		return new ResponseHelper(1, "Video folder updated", data).response();
	}

	static async delete(id: string) {
		const data = await VideoFolder.findById(id);
		if (!data) {
			return new ResponseHelper(-1, "Video folder not found").response();
		}

		if (data.isSubFolder) {
			await VideoFolder.deleteOne({ _id: data._id });
			return new ResponseHelper(1, "Video subfolder deleted", data).response();
		}

		await VideoFolder.deleteMany({
			$or: [
				{ _id: data._id },
				{ isSubFolder: true, folderName: data.folderName },
			],
		});
		return new ResponseHelper(1, "Video folder and subfolders deleted", data).response();
	}
}
