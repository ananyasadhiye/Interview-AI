import { create } from "zustand";

export type InterviewType = "hr" | "technical" | "behavioural";
export type Difficulty = "fresher" | "mid" | "senior";
export type InterviewMode = "practice" | "real";
export type AvatarState = "idle" | "thinking" | "speaking" | "listening" | "processing";

export interface QuestionFeedback {
  question: string;
  answer: string;
  feedback: string;
}

export interface ModelAnswer {
  question: string;
  modelAnswer: string;
}

export interface Report {
  overallScore: number;
  readinessScore?: number;
  communicationScore: number;
  relevanceScore: number;
  depthScore: number;
  confidenceScore: number;
  fillerWordSummary?: string;
  strengths: string[];
  improvements: string[];
  questionFeedback: QuestionFeedback[];
  modelAnswers?: ModelAnswer[];
  weakestArea?: string;
}

export interface SavedInterview {
  id: string;
  date: string;
  jobRole: string;
  interviewType: InterviewType;
  difficulty: Difficulty;
  report: Report;
  webcamConfidence?: number;
}

interface State {
  apiKey: string;
  userName: string;
  resumeText: string;
  resumeName: string;
  jobRole: string;
  interviewType: InterviewType;
  difficulty: Difficulty;
  numQuestions: 5 | 7 | 10;
  enableWebcam: boolean;
  college: string;
  branch: string;
  graduationYear: string;
  interviewMode: InterviewMode;
  fillerCounts: { word: string; count: number }[][];
  perQuestionFeedback: string[];
  questions: string[];
  answers: string[];
  currentQuestionIndex: number;
  avatarState: AvatarState;
  report: Report | null;
  webcamConfidence: number;
  isLoading: boolean;
  error: string | null;
  set: (p: Partial<State>) => void;
  reset: () => void;
}

const initial = {
  apiKey: typeof window !== "undefined"
    ? (import.meta.env.VITE_GROQ_API_KEY || localStorage.getItem("groq_api_key") || "")
    : "",
  userName: typeof window !== "undefined" ? localStorage.getItem("user_name") || "" : "",
  resumeText: "",
  resumeName: "",
  jobRole: "",
  interviewType: "technical" as InterviewType,
  difficulty: "mid" as Difficulty,
  numQuestions: 5 as 5 | 7 | 10,
  enableWebcam: false,
  college: "",
  branch: "",
  graduationYear: "",
  interviewMode: "practice" as InterviewMode,
  fillerCounts: [] as { word: string; count: number }[][],
  perQuestionFeedback: [] as string[],
  questions: [],
  answers: [],
  currentQuestionIndex: 0,
  avatarState: "idle" as AvatarState,
  report: null,
  webcamConfidence: 0,
  isLoading: false,
  error: null,
};

export const useInterview = create<State>((set) => ({
  ...initial,
  set: (p) => {
    if (p.apiKey !== undefined && typeof window !== "undefined")
      localStorage.setItem("groq_api_key", p.apiKey);
    if (p.userName !== undefined && typeof window !== "undefined")
      localStorage.setItem("user_name", p.userName);
    set(p);
  },
  reset: () =>
    set((s) => ({
      ...initial,
      apiKey: s.apiKey,
      userName: s.userName,
      resumeText: s.resumeText,
      resumeName: s.resumeName,
      jobRole: s.jobRole,
      interviewType: s.interviewType,
      difficulty: s.difficulty,
      numQuestions: s.numQuestions,
      enableWebcam: s.enableWebcam,
      college: s.college,
      branch: s.branch,
      graduationYear: s.graduationYear,
      interviewMode: s.interviewMode,
    })),
}));

// History storage (localStorage)
const HISTORY_KEY = "interview_history";

export function getHistory(): SavedInterview[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveToHistory(entry: SavedInterview) {
  if (typeof window === "undefined") return;
  const list = getHistory();
  list.unshift(entry);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 50)));
}

export function deleteFromHistory(id: string) {
  if (typeof window === "undefined") return;
  const list = getHistory().filter((x) => x.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
}
