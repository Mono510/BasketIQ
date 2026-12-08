import type { LevelId } from './content';
import type { CoachSpecialty, SpecialistReplyPose } from './coach-specialists';
import specialistCoaches from './coach-specialists.json';
import mentalCoach from './mental-coach.json';

const endpoint = process.env.EXPO_PUBLIC_COACH_API_URL?.trim();
export const coachHasServer = Boolean(endpoint);

export type HistoryTurn = { role: 'user' | 'coach'; text: string };
export type MentalReplyPose = keyof typeof mentalCoach.replyPoses;
export type GeminiReply = {
  text: string;
  lessonId: string;
  pose?: MentalReplyPose;
  specialistPose?: SpecialistReplyPose;
};

export class GeminiRequestError extends Error {
  constructor(public readonly status: number) {
    super('La API del coach no está disponible.');
    this.name = 'GeminiRequestError';
  }
}

export async function askGemini(payload: {
  message: string;
  history: HistoryTurn[];
  profile?: 'psicologia' | 'psicologia-chat' | CoachSpecialty;
  contextId?: string;
  suggestedLessonId?: string;
  level?: LevelId;
}): Promise<GeminiReply> {
  if (!endpoint) throw new Error('Coach Carter está en modo local.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), payload.profile && payload.profile !== 'psicologia' ? 26_000 : 14_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) throw new GeminiRequestError(response.status);
    const result = await response.json();
    if (result?.source !== 'gemini' || typeof result.text !== 'string' || !result.text.trim()) {
      throw new Error('La API del coach devolvió una respuesta inválida.');
    }
    const profile = payload.profile;
    const pose = typeof result.pose === 'string' ? result.pose : '';
    const specialist = profile === 'tecnica' || profile === 'gimnasio' ? specialistCoaches[profile] : undefined;
    return {
      text: result.text.trim(),
      lessonId: typeof result.lessonId === 'string' ? result.lessonId : '',
      pose: !specialist && Object.hasOwn(mentalCoach.replyPoses, pose) ? pose as MentalReplyPose : undefined,
      specialistPose: specialist && Object.hasOwn(specialist.replyPoses, pose) ? pose as SpecialistReplyPose : undefined,
    };
  } finally {
    clearTimeout(timeout);
  }
}
