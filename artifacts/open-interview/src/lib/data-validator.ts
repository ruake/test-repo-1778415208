export interface ValidatedChannel {
  id: string;
  name: string;
  description: string;
  questionCount: number;
  tags: string[];
}

export interface ValidatedQuestion {
  id: string;
  question: string;
  answer: string;
  channel: string;
  difficulty: "easy" | "medium" | "hard" | "expert";
  tags: string[];
  tldr: string;
  eli5: string;
  companies: string[];
  diagram: string | null;
  voiceKeywords: string[];
  voiceSuitable: boolean;
  relatedIds: string[];
}

export interface ValidatedFlashcard {
  id: string;
  front: string;
  back: string;
  channel: string;
  tags: string[];
}

function ensureString(val: unknown, fallback = ""): string {
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed !== "" ? trimmed : fallback;
  }
  if (typeof val === "number" || typeof val === "boolean" || typeof val === "bigint") {
    return String(val);
  }
  return fallback;
}

function ensureNumber(val: unknown, fallback = 0): number {
  if (typeof val === "number" && !isNaN(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const num = Number(val);
    if (!isNaN(num)) return num;
  }
  return fallback;
}

function ensureStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map(v => {
      if (typeof v === "string") return v.trim();
      if (typeof v === "number" || typeof v === "boolean" || typeof v === "bigint") {
        return String(v);
      }
      return null;
    }).filter((v): v is string => v !== null && v.trim() !== "");
  }
  if (typeof val === "string" && val.trim() !== "") return [val.trim()];
  if (typeof val === "number" && !isNaN(val)) return [String(val)];
  return [];
}

function ensureBoolean(val: unknown, fallback = false): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const normalized = val.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return fallback;
}

const VALID_DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;

function ensureDifficulty(val: unknown): "easy" | "medium" | "hard" | "expert" {
  if (typeof val !== "string") return "medium";
  const normalized = val.trim().toLowerCase();
  return VALID_DIFFICULTIES.includes(normalized as (typeof VALID_DIFFICULTIES)[number]) 
    ? normalized as "easy" | "medium" | "hard" | "expert"
    : "medium";
}

export function validateChannel(raw: unknown): ValidatedChannel | null {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const id = ensureString(obj.id);
  const name = ensureString(obj.name);
  if (!id || !name) return null;
  return {
    id,
    name,
    description: ensureString(obj.description, "No description available"),
    questionCount: ensureNumber(obj.questionCount, 0),
    tags: ensureStringArray(obj.tags),
  };
}

export function validateChannels(raw: unknown): ValidatedChannel[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(validateChannel).filter((c): c is ValidatedChannel => c !== null);
}

export function validateQuestion(raw: unknown): ValidatedQuestion | null {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const id = ensureString(obj.id);
  const question = ensureString(obj.question);
  const answer = ensureString(obj.answer);
  const channel = ensureString(obj.channel);
  if (!id || !question || !answer || !channel) return null;
  return {
    id,
    question,
    answer,
    channel,
    difficulty: ensureDifficulty(obj.difficulty),
    tags: ensureStringArray(obj.tags),
    tldr: ensureString(obj.tldr, ""),
    eli5: ensureString(obj.eli5, ""),
    companies: ensureStringArray(obj.companies),
    diagram: (() => {
      if (typeof obj.diagram === "string") {
        const trimmed = obj.diagram.trim();
        return trimmed !== "" ? trimmed : null;
      }
      if (typeof obj.diagram === "number" && !isNaN(obj.diagram)) {
        return String(obj.diagram);
      }
      return null;
    })(),
    voiceKeywords: ensureStringArray(obj.voiceKeywords),
    voiceSuitable: ensureBoolean(obj.voiceSuitable, false),
    relatedIds: ensureStringArray(obj.relatedIds),
  };
}

export function validateQuestions(raw: unknown): ValidatedQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(validateQuestion).filter((q): q is ValidatedQuestion => q !== null);
}

export function validateFlashcard(raw: unknown): ValidatedFlashcard | null {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const front = ensureString(obj.front);
  const back = ensureString(obj.back);
  if (!front || !back) return null;
  return {
    id: ensureString(obj.id, `fc_${front.slice(0, 20).replace(/\s+/g, '_')}`),
    front,
    back,
    channel: ensureString(obj.channel, "all"),
    tags: ensureStringArray(obj.tags),
  };
}

export function validateFlashcards(raw: unknown): ValidatedFlashcard[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(validateFlashcard).filter((f): f is ValidatedFlashcard => f !== null);
}
