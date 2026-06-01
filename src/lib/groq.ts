const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

async function callGroq(apiKey: string, system: string, user: string): Promise<string> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.7,
    }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Groq API error (${res.status}): ${txt.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

function stripFences(s: string) {
  return s.replace(/```json|```/g, "").trim();
}

export async function generateQuestions(opts: {
  apiKey: string;
  resumeText: string;
  jobRole: string;
  interviewType: string;
  difficulty: string;
  numQuestions: number;
  college?: string;
  branch?: string;
}): Promise<string[]> {
  const sys = `You are a warm, expert interviewer conducting a fresher interview. Based on the candidate's resume, college, branch, and target role, generate exactly ${opts.numQuestions} interview questions.

Rules:
- If interview type is "hr": focus on "Tell me about yourself", strengths/weaknesses, career goals, why this company, where do you see yourself in 5 years
- If interview type is "technical": ask about their specific projects from resume by name, core CS fundamentals (OOP, DBMS, OS basics), and role-relevant skills
- If interview type is "behavioural": ask about teamwork, handling pressure, college achievements, extracurriculars
- Always include "Tell me about yourself" as the FIRST question
- Ask about specific projects mentioned in the resume by name
- Keep questions appropriate for a fresher with no work experience
- Tone should be friendly and encouraging

Return ONLY a raw JSON array of strings. No explanation, no markdown, no backticks.`;
  const user = `Resume: ${opts.resumeText.slice(0, 4000)} | College: ${opts.college || ""} | Branch: ${opts.branch || ""} | Job Role: ${opts.jobRole} | Interview Type: ${opts.interviewType} | Level: fresher`;
  const raw = await callGroq(opts.apiKey, sys, user);
  const clean = stripFences(raw);
  const match = clean.match(/\[[\s\S]*\]/);
  const json = match ? match[0] : clean;
  const arr = JSON.parse(json);
  if (!Array.isArray(arr)) throw new Error("Bad question format");
  return arr.map((q) => String(q)).slice(0, opts.numQuestions);
}

export async function evaluateInterview(opts: {
  apiKey: string;
  jobRole: string;
  interviewType: string;
  qa: { question: string; answer: string }[];
  webcamConfidence?: number;
  fillerCounts?: { word: string; count: number }[][];
}) {
  const sys = `You are an expert interview coach evaluating a fresher candidate. Return ONLY a raw JSON object with NO markdown and NO backticks with these exact keys:
- overallScore (number 0-100)
- readinessScore (number 0-100) — how ready are they for their first job
- communicationScore (number 0-100)
- relevanceScore (number 0-100)
- depthScore (number 0-100)
- confidenceScore (number 0-100)
- fillerWordSummary (string) — one sentence summary of filler word usage
- strengths (array of 3 strings)
- improvements (array of 3 strings)
- modelAnswers (array of objects: { question: string, modelAnswer: string }) — ideal 3-4 sentence answer per question
- questionFeedback (array of objects: { question: string, answer: string, feedback: string })
- weakestArea (string) — exactly one of: "communication" | "depth" | "confidence" | "relevance"`;
  const extra = opts.webcamConfidence !== undefined
    ? ` | Observed non-verbal confidence (from webcam/voice signal, 0-100): ${opts.webcamConfidence}`
    : "";
  const user = `Job Role: ${opts.jobRole} | Interview Type: ${opts.interviewType}${extra} | Filler words detected: ${JSON.stringify(opts.fillerCounts || [])} | Questions and Answers: ${JSON.stringify(opts.qa)}`;
  const raw = await callGroq(opts.apiKey, sys, user);
  const clean = stripFences(raw);
  const match = clean.match(/\{[\s\S]*\}/);
  return JSON.parse(match ? match[0] : clean);
}

export async function getHint(opts: {
  apiKey: string;
  question: string;
  transcript: string;
}): Promise<string> {
  const sys = "You are a helpful interview coach for freshers. Give a 2-sentence hint to help answer this question. Be encouraging. Do not give the full answer.";
  const user = `Question: ${opts.question} | Candidate so far: ${opts.transcript}`;
  const raw = await callGroq(opts.apiKey, sys, user);
  return stripFences(raw).trim();
}

export async function getQuickFeedback(opts: {
  apiKey: string;
  question: string;
  answer: string;
}): Promise<string> {
  const sys = "You are an encouraging interview coach for freshers. Give exactly 1-2 sentences of feedback on this answer. Start with what was good, then one specific improvement tip. Be warm and concise.";
  const user = `Question: ${opts.question} | Answer: ${opts.answer}`;
  const raw = await callGroq(opts.apiKey, sys, user);
  return stripFences(raw).trim();
}
