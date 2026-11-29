import type { Context } from "hono";
import mongoose from "mongoose";
import { DB_CONNECT } from "../../../../database/db.js";
import { ENV } from "../../../../env/env.js";
import { PyqRepo, type PyqQuestionRecord } from "../repo/pyq.repo.js";

function parseAnswers(body: unknown): { answers?: Record<number, string>; error?: string } {
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return { error: "Request body must be an object" };
	}

	const source = body as Record<string, unknown>;
	const rawAnswers = source.answers;
	if (
		typeof rawAnswers !== "object" ||
		rawAnswers === null ||
		Array.isArray(rawAnswers)
	) {
		return { error: "Answers must be an object" };
	}

	const answers: Record<number, string> = {};
	for (const [rawIndex, answer] of Object.entries(rawAnswers)) {
		const index = Number(rawIndex);
		if (!Number.isSafeInteger(index) || index < 0) {
			return { error: "Answer question indexes must be non-negative integers" };
		}
		if (typeof answer !== "string" || answer.length > 10_000) {
			return { error: "Each answer must be a string of 10,000 characters or fewer" };
		}
		if (answer.trim()) answers[index] = answer.trim();
	}

	return { answers };
}

export class PyqController {
	static async findAll(c: Context) {
		try {
			await DB_CONNECT(ENV.DB_URI);
			const pyqTests = await PyqRepo.findAll();
			c.status(200);
			return c.json({ message: "PYQ tests found", data: pyqTests });
		} catch (error) {
			console.error("Could not load PYQ tests", error);
			c.status(500);
			return c.json({ message: "Could not load PYQ tests" });
		}
	}

	static async find(c: Context) {
		const id = c.req.param("id");
		if (!id || !mongoose.isValidObjectId(id)) {
			c.status(400);
			return c.json({ message: "A valid PYQ test id is required" });
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const pyqTest = await PyqRepo.findById(id);
			if (!pyqTest) {
				c.status(404);
				return c.json({ message: "PYQ test not found" });
			}

			const { questions: questionSet, ...testData } = pyqTest.toObject();
			const questions = questionSet?.questions ?? [];
			c.status(200);
			return c.json({
				message: "PYQ test found",
				data: {
					...testData,
					questions: questions.map((question: PyqQuestionRecord) => ({
						_id: question._id ? String(question._id) : undefined,
						title: question.title,
						description: question.description ?? "",
						questionType: question.questionType ?? "OPTIONS",
						correctAnswerScore: question.correctAnswerScore ?? "4",
						wrongAnswerScore: question.wrongAnswerScore ?? "-1",
						answerOptions: question.answerOptions ?? [],
						topic: question.topic ?? "",
						subtopic: question.subtopic ?? "",
					})),
				},
			});
		} catch (error) {
			console.error("Could not load PYQ test", error);
			c.status(500);
			return c.json({ message: "Could not load PYQ test" });
		}
	}

	static async submit(c: Context) {
		const id = c.req.param("id");
		if (!id || !mongoose.isValidObjectId(id)) {
			c.status(400);
			return c.json({ message: "A valid PYQ test id is required" });
		}

		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			c.status(400);
			return c.json({ message: "Invalid JSON request body" });
		}

		const parsed = parseAnswers(body);
		if (parsed.error || !parsed.answers) {
			c.status(400);
			return c.json({ message: parsed.error ?? "Answers are required" });
		}

		try {
			await DB_CONNECT(ENV.DB_URI);
			const pyqTest = await PyqRepo.findById(id);
			if (!pyqTest) {
				c.status(404);
				return c.json({ message: "PYQ test not found" });
			}

			const questions = pyqTest.questions?.questions ?? [];
			for (const [index, answer] of Object.entries(parsed.answers)) {
				const question = questions[Number(index)];
				if (!question) {
					c.status(400);
					return c.json({ message: "An answer references an unknown question" });
				}
				if (
					question.questionType !== "SUBJECTIVE" &&
					!(question.answerOptions ?? []).includes(answer)
				) {
					c.status(400);
					return c.json({ message: "An answer is not a valid question option" });
				}
			}

			let correct = 0;
			let incorrect = 0;
			let unanswered = 0;
			let ungraded = 0;
			let score = 0;
			let maxScore = 0;

			for (const [index, question] of questions.entries()) {
				const expected = question.correctOption?.trim();
				const answer = parsed.answers[index];
				if (!expected) {
					if (answer) ungraded += 1;
					else unanswered += 1;
					continue;
				}

				const correctScore = Number(question.correctAnswerScore ?? "4");
				const wrongScore = Number(question.wrongAnswerScore ?? "-1");
				if (!Number.isFinite(correctScore) || !Number.isFinite(wrongScore)) {
					throw new Error(`Invalid score configuration for PYQ question ${index}`);
				}
				maxScore += correctScore;

				if (!answer) {
					unanswered += 1;
				} else if (answer.trim().toLocaleLowerCase() === expected.toLocaleLowerCase()) {
					correct += 1;
					score += correctScore;
				} else {
					incorrect += 1;
					score += wrongScore;
				}
			}

			c.status(200);
			return c.json({
				message: "PYQ test submitted",
				data: { correct, incorrect, unanswered, ungraded, score, maxScore },
			});
		} catch (error) {
			console.error("Could not submit PYQ test", error);
			c.status(500);
			return c.json({ message: "Could not submit PYQ test" });
		}
	}
}
