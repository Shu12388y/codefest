import mongoose from "mongoose";

const testQuestionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  questionType: {
    type: String,
    default: "OPTIONS",
  },
  correctAnswerScore: {
    type: String,
    default: "4",
  },
  wrongAnswerScore: {
    type: String,
    default: "-1",
  },
  answerOptions: {
    type: [String],
  },
  correctOption: {
    type: String,
  },
  topic: {
    type: String,
  },
  subtopic: {
    type: String,
  },
});

const testQuestionsSchema = new mongoose.Schema(
  {
    questions: {
      type: [testQuestionSchema],
    },
  },
  {
    timestamps: true,
  },
);


export const TestQuestions = mongoose.models.testquestions || mongoose.model("testquestion",testQuestionsSchema);