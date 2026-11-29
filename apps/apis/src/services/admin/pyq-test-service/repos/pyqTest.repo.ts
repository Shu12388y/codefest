import mongoose from "mongoose";
import { ResponseHelper } from "../../../../helpers/Response.js";
import { PyqTest } from "../../../../schema/pyq-test/pyqTest.Schema.js";

export interface PyqTestInput {
	name: string;
	description?: string;
	testType?: string;
	price?: string;
	isActive?: boolean;
	questions?: mongoose.Types.ObjectId;
	metaTag?: string;
}

export class PyqTestRepo {
	static async create(input: PyqTestInput) {
		const data = await PyqTest.create(input);
		return new ResponseHelper(1, "PYQ test created", data).response();
	}

	static async findAll() {
		const data = await PyqTest.find().sort({ createdAt: -1 });
		return new ResponseHelper(1, "PYQ tests found", data).response();
	}

	static async findById(id: string) {
		const data = await PyqTest.findById(id);
		if (!data) {
			return new ResponseHelper(-1, "PYQ test not found").response();
		}

		return new ResponseHelper(1, "PYQ test found", data).response();
	}

	static async update(id: string, input: Partial<PyqTestInput>) {
		const data = await PyqTest.findByIdAndUpdate(id, input, {
			returnDocument: "after",
			runValidators: true,
		});
		if (!data) {
			return new ResponseHelper(-1, "PYQ test not found").response();
		}

		return new ResponseHelper(1, "PYQ test updated", data).response();
	}

	static async delete(id: string) {
		const data = await PyqTest.findByIdAndDelete(id);
		if (!data) {
			return new ResponseHelper(-1, "PYQ test not found").response();
		}

		return new ResponseHelper(1, "PYQ test deleted", data).response();
	}
}
