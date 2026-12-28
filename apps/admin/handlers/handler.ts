import { api } from "../apis/api";

export const signupHandler = async ({
  email,
  password,
}: {
  email: string;
  password: string;
}) => {
  try {
    const response = await api.post("/api/v1/admin/signup", {
      email,
      password,
    });

    return response.data;
  } catch (error) {
    throw new Error(String(error));
  }
};

export const loginHandler = async ({
  email,
  password,
}: {
  email: string;
  password: string;
}) => {
  try {
    const response = await api.post("/api/v1/admin/login", {
      email,
      password,
    });

    return response.data;
  } catch (error) {
    throw new Error(String(error));
  }
};

export const blogs = async () => {
  try {
    const response = await api.get("/api/v1/admin/blogs");
    return response.data;
  } catch (error) {
    throw new Error(String(error));
  }
};

export type BlogPayload = {
  title: string;
  body: string;
  author: string;
  metatags: string;
  thumbnail: string;
};

export const createBlog = async (payload: FormData) => {
  const response = await api.post("/api/v1/admin/blog", payload, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const updateBlog = async ({ id, thumbnailFile, ...payload }: BlogPayload & { id: string; thumbnailFile?: File }) => {
  const requestPayload = thumbnailFile
    ? (() => {
        const formData = new FormData();
        Object.entries(payload).forEach(([key, value]) => formData.append(key, value));
        formData.append("thumbnail", thumbnailFile);
        return formData;
      })()
    : payload;
  const response = await api.patch(`/api/v1/admin/blog/${id}`, requestPayload, thumbnailFile ? {
    headers: { "Content-Type": "multipart/form-data" },
  } : undefined);
  return response.data;
};

export const deleteBlog = async (id: string) => {
  const response = await api.delete(`/api/v1/admin/blog/${id}`);
  return response.data;
};

export const blog = async (title: string) => {
  try {
    const response = await api.get(`/api/v1/admin/blog/${encodeURIComponent(title)}`);
    return response.data;
  } catch (error) {
    throw new Error(String(error));
  }
};

export const jobs = async () => {
  try {
    const response = await api.get("/api/v1/admin/jobs");
    return response.data;
  } catch (error) {
    throw new Error(String(error));
  }
};

export const job = async (title: string) => {
  try {
    const response = await api.get(`/api/v1/admin/job/${encodeURIComponent(title)}`);
    return response.data;
  } catch (error) {
    throw new Error(String(error));
  }
};

export type JobPayload = {
  title: string;
  role: string;
  tags: string;
  overview: string;
  selectionProcess: string;
  applicationProcess: string;
  organization: string;
  eligiblity: string;
  qualification: string;
  branch: string;
  experience: string;
  salary: string;
  location: string;
  applicationDate: string;
  applicationDeadline: string;
  interviewDate: string;
  applyLink: string;
};

export const createJob = async (payload: JobPayload) => {
  const response = await api.post("/api/v1/admin/job", payload);
  return response.data;
};

export const updateJob = async ({ id, ...payload }: JobPayload & { id: string }) => {
  const response = await api.patch(`/api/v1/admin/job/${id}`, payload);
  return response.data;
};

export const deleteJob = async (id: string) => {
  const response = await api.delete(`/api/v1/admin/job/${id}`);
  return response.data;
};

export const analysis = async () => {
  const response = await api.get("/api/v1/admin/analysis");
  return response.data;
};

export const generateQuestion = async (topic: string) => {
  const response = await api.post("/api/v1/admin/call", { ip: topic });
  return response.data as { data?: string; message?: string };
};

export type QuestionPayload = {
  title: string;
  description: string;
  tags: string;
  testInput: string;
  testOutput: string;
  judgeInput: string;
  judgeOutput: string;
};

export const createQuestion = async (payload: QuestionPayload) => {
  const response = await api.post("/api/v1/admin/question", payload);
  return response.data as { data?: QuestionPayload & { _id: string }; message?: string };
};

export const questions = async () => {
  const response = await api.get("/api/v1/admin/questions");
  return response.data as { data?: Array<QuestionPayload & { _id: string; createdAt?: string; updatedAt?: string }>; message?: string };
};

export const question = async (id: string) => {
  const response = await api.get(`/api/v1/admin/question/${id}`);
  return response.data as { data?: QuestionPayload & { _id: string; createdAt?: string; updatedAt?: string }; message?: string };
};

export const updateQuestion = async ({ id, ...payload }: QuestionPayload & { id: string }) => {
  const response = await api.patch(`/api/v1/admin/question/${id}`, payload);
  return response.data as { data?: QuestionPayload & { _id: string; createdAt?: string; updatedAt?: string }; message?: string };
};

export const deleteQuestion = async (id: string) => {
  const response = await api.delete(`/api/v1/admin/question/${id}`);
  return response.data as { data?: { _id: string }; message?: string };
};

export type PyqTestPayload = {
  name: string;
  description?: string;
  testType?: string;
  price?: string;
  isActive?: boolean;
  questions?: string;
  metaTag?: string;
};

export type PyqTest = PyqTestPayload & {
  _id: string;
  createdAt?: string;
  updatedAt?: string;
};

type PyqTestResponse<T> = {
  data: T;
  message: string;
};

export type GeneratedPyqQuestion = {
  title: string;
  description: string;
  questionType: string;
  correctAnswerScore: string;
  wrongAnswerScore: string;
  answerOptions: string[];
  correctOption: string;
  topic: string;
  subtopic: string;
};

export type PyqQuestionSet = {
  _id: string;
  questions: Array<GeneratedPyqQuestion & { _id?: string }>;
  createdAt?: string;
  updatedAt?: string;
};

export const extractPyqQuestions = async (file: File) => {
  const formData = new FormData();
  formData.append("pdf", file);

  const response = await api.post<PyqTestResponse<PyqQuestionSet>>(
    "/api/v1/admin/pyq-questions/upload",
    formData,
  );
  return response.data.data;
};

export const getPyqQuestionSets = async () => {
  const response = await api.get<PyqTestResponse<PyqQuestionSet[]>>(
    "/api/v1/admin/pyq-questions",
  );
  return response.data.data;
};

export const getPyqQuestionSet = async (id: string) => {
  const response = await api.get<PyqTestResponse<PyqQuestionSet>>(
    `/api/v1/admin/pyq-questions/${id}`,
  );
  return response.data.data;
};

export const updatePyqQuestionSet = async (
  id: string,
  questions: GeneratedPyqQuestion[],
) => {
  const response = await api.patch<PyqTestResponse<PyqQuestionSet>>(
    `/api/v1/admin/pyq-questions/${id}`,
    { questions },
  );
  return response.data.data;
};

export const getPyqTests = async () => {
  const response = await api.get<PyqTestResponse<PyqTest[]>>(
    "/api/v1/admin/pyq-tests",
  );
  return response.data.data;
};

export const getPyqTest = async (id: string) => {
  const response = await api.get<PyqTestResponse<PyqTest>>(
    `/api/v1/admin/pyq-tests/${id}`,
  );
  return response.data.data;
};

export const createPyqTest = async (payload: PyqTestPayload) => {
  const response = await api.post<PyqTestResponse<PyqTest>>(
    "/api/v1/admin/pyq-tests",
    payload,
  );
  return response.data.data;
};

export const updatePyqTest = async (
  id: string,
  payload: PyqTestPayload,
) => {
  const response = await api.patch<PyqTestResponse<PyqTest>>(
    `/api/v1/admin/pyq-tests/${id}`,
    payload,
  );
  return response.data.data;
};

export const deletePyqTest = async (id: string) => {
  const response = await api.delete<PyqTestResponse<PyqTest>>(
    `/api/v1/admin/pyq-tests/${id}`,
  );
  return response.data.data;
};

export type VideoFolderPayload = {
  folderName: string;
  isSubFolder?: boolean;
  subFolderName?: string;
  content?: string;
};

export type VideoFolder = VideoFolderPayload & {
  _id: string;
  createdAt?: string;
  updatedAt?: string;
};

type VideoFolderResponse<T> = {
  data: T;
  message: string;
};

function videoFolderAuth(token: string) {
  return { headers: { Authorization: `Bearer ${token}` } };
}

export const getVideoFolders = async (token: string) => {
  const response = await api.get<VideoFolderResponse<VideoFolder[]>>(
    "/api/v1/admin/video-folders",
    videoFolderAuth(token),
  );
  return response.data.data;
};

export const getVideoFolder = async (token: string, id: string) => {
  const response = await api.get<VideoFolderResponse<VideoFolder>>(
    `/api/v1/admin/video-folders/${encodeURIComponent(id)}`,
    videoFolderAuth(token),
  );
  return response.data.data;
};

export const createVideoFolder = async (
  token: string,
  payload: VideoFolderPayload,
) => {
  const response = await api.post<VideoFolderResponse<VideoFolder>>(
    "/api/v1/admin/video-folders",
    payload,
    videoFolderAuth(token),
  );
  return response.data.data;
};

export const updateVideoFolder = async (
  token: string,
  id: string,
  payload: Partial<VideoFolderPayload>,
) => {
  const response = await api.patch<VideoFolderResponse<VideoFolder>>(
    `/api/v1/admin/video-folders/${encodeURIComponent(id)}`,
    payload,
    videoFolderAuth(token),
  );
  return response.data.data;
};

export const deleteVideoFolder = async (token: string, id: string) => {
  const response = await api.delete<VideoFolderResponse<VideoFolder>>(
    `/api/v1/admin/video-folders/${encodeURIComponent(id)}`,
    videoFolderAuth(token),
  );
  return response.data.data;
};

export type NotesFolderPayload = {
  folderName: string;
  hasFolder?: boolean;
  subfolderName?: string;
};

export type NotesFolder = NotesFolderPayload & {
  _id: string;
  hasFolder: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type NotesFile = {
  _id: string;
  folderName: string | NotesFolder;
  pdfLink: string;
  createdAt?: string;
  updatedAt?: string;
};

type NotesResponse<T> = {
  data?: T;
  message?: string;
};

export const getNotesFolders = async () => {
  const response = await api.get<NotesResponse<NotesFolder[]>>("/api/v1/admin/notes/folders");
  if (!Array.isArray(response.data.data)) {
    throw new Error(response.data.message || "The notes service returned invalid folders.");
  }
  return response.data.data;
};

export const createNotesFolder = async (payload: NotesFolderPayload) => {
  const response = await api.post<NotesResponse<NotesFolder>>(
    "/api/v1/admin/notes/folders",
    payload,
  );
  if (!response.data.data?._id) {
    throw new Error(response.data.message || "The notes service did not return the created folder.");
  }
  return response.data.data;
};

export const updateNotesFolder = async (
  id: string,
  payload: Partial<NotesFolderPayload>,
) => {
  const response = await api.patch<NotesResponse<NotesFolder>>(
    `/api/v1/admin/notes/folders/${encodeURIComponent(id)}`,
    payload,
  );
  if (!response.data.data?._id) {
    throw new Error(response.data.message || "The notes service did not return the updated folder.");
  }
  return response.data.data;
};

export const deleteNotesFolder = async (id: string) => {
  await api.delete<NotesResponse<NotesFolder>>(
    `/api/v1/admin/notes/folders/${encodeURIComponent(id)}`,
  );
  return id;
};

export const getNotesFiles = async (folderId: string) => {
  const response = await api.get<NotesResponse<NotesFile[]>>(
    `/api/v1/admin/notes/folders/${encodeURIComponent(folderId)}/files`,
  );
  if (!Array.isArray(response.data.data)) {
    throw new Error(response.data.message || "The notes service returned invalid files.");
  }
  return response.data.data;
};

export const uploadNotesFiles = async (folderId: string, files: File[]) => {
  const formData = new FormData();
  files.forEach((file) => formData.append("pdf", file));
  const response = await api.post<NotesResponse<NotesFile[]>>(
    `/api/v1/admin/notes/folders/${encodeURIComponent(folderId)}/files`,
    formData,
  );
  if (!Array.isArray(response.data.data)) {
    throw new Error(response.data.message || "The notes service did not return uploaded files.");
  }
  return response.data.data;
};

export const replaceNotesFile = async (id: string, file: File) => {
  const formData = new FormData();
  formData.append("pdf", file);
  const response = await api.patch<NotesResponse<NotesFile>>(
    `/api/v1/admin/notes/${encodeURIComponent(id)}`,
    formData,
  );
  if (!response.data.data?._id) {
    throw new Error(response.data.message || "The notes service did not return the updated file.");
  }
  return response.data.data;
};

export const deleteNotesFile = async (id: string) => {
  await api.delete<NotesResponse<NotesFile>>(
    `/api/v1/admin/notes/${encodeURIComponent(id)}`,
  );
  return id;
};

export type SubmissionLog = {
  _id: string;
  userId: string;
  code: string;
  language: string;
  stdout?: string;
  stderr?: string;
  stdin?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
};

export const submissions = async () => {
  const response = await api.get("/api/v1/admin/submissions");
  return response.data as { data?: SubmissionLog[]; message?: string };
};
