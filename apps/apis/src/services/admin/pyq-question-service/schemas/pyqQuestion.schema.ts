import { z } from "zod";

export const MAX_PYQ_QUESTIONS = 100;

export const pyqQuestionSchema = z.object({
	title: z.string().trim().min(1),
	description: z.string().default(""),
	questionType: z.string().default("OPTIONS"),
	correctAnswerScore: z
		.union([z.string(), z.number().transform((score) => String(score))])
		.optional()
		.default("4"),
	wrongAnswerScore: z
		.union([z.string(), z.number().transform((score) => String(score))])
		.optional()
		.default("-1"),
	answerOptions: z.array(z.string()).default([]),
	correctOption: z.string().default(""),
	topic: z.string().default(""),
	subtopic: z.string().default(""),
});

export const generatedPyqQuestionsSchema = z.object({
	questions: z
		.array(pyqQuestionSchema)
		.min(1)
		.max(MAX_PYQ_QUESTIONS),
});

export const updatePyqQuestionSetSchema = z.object({
	questions: z
		.array(pyqQuestionSchema)
		.min(1)
		.max(MAX_PYQ_QUESTIONS),
});

export type PyqQuestionInput = z.infer<typeof pyqQuestionSchema>;
export type GeneratedPyqQuestions = z.infer<
	typeof generatedPyqQuestionsSchema
>;
