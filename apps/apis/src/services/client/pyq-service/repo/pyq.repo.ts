import { PyqTest } from "../../../../schema/pyq-test/pyqTest.Schema.js";

export type PyqQuestionRecord = {
	_id?: unknown;
	title: string;
	description?: string;
	questionType?: string;
	correctAnswerScore?: string;
	wrongAnswerScore?: string;
	answerOptions?: string[];
	correctOption?: string;
	topic?: string;
	subtopic?: string;
};

export type PyqQuestionSet = {
	questions: PyqQuestionRecord[];
};

export class PyqRepo {
	static async findAll() {
		return PyqTest.find({ isActive: { $ne: false } }).sort({ createdAt: -1 });
	}

	static async findById(id: string) {
		return PyqTest.findOne({ _id: id, isActive: { $ne: false } }).populate<{
			questions: PyqQuestionSet | null;
		}>("questions");
	}
}
