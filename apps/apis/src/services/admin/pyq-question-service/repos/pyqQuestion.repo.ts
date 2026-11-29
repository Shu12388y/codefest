import { TestQuestions } from "../../../../schema/test-question/testQuestion.model.js";
import type { PyqQuestionInput } from "../schemas/pyqQuestion.schema.js";

export class PyqQuestionRepo {
	static async create(questions: PyqQuestionInput[]) {
		return TestQuestions.create({ questions });
	}

	static async findAll() {
		return TestQuestions.find().sort({ createdAt: -1 });
	}

	static async findById(id: string) {
		return TestQuestions.findById(id);
	}

	static async update(id: string, questions: PyqQuestionInput[]) {
		return TestQuestions.findByIdAndUpdate(
			id,
			{ questions },
			{ returnDocument: "after", runValidators: true },
		);
	}
}
