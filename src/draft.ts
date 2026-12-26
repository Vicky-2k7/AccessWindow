import type { Step } from "./engine.ts";
type Session = { prompt: (s: string) => Promise<string>; destroy: () => void };
const model = (globalThis as any).LanguageModel as
  | undefined
  | { availability: () => Promise<string>; create: () => Promise<Session> };
export async function supported() {
  try {
    return (await model?.availability()) === "available";
  } catch {
    return false;
  }
}
export async function draft(goal: string) {
  if (!model || !(await supported())) throw Error();
  const session = await model.create();
  try {
    const raw = await session.prompt(
      "Convert this public service goal into 1 to 7 steps. Output only a JSON array of objects with task (string), place (string), requires (array of zero-based indices of earlier tasks), documents (array of strings for documents brought from home). Keep independent steps independent. No invented official hours. Goal: " +
        goal,
    );
    const data = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    if (!Array.isArray(data) || !data.length || data.length > 7) throw Error();
    const valid = (s: unknown) =>
      typeof s === "string" && s.trim() && s.length < 120;
    const steps: Step[] = data.map((s, i) => {
      if (
        !valid(s.task) ||
        !valid(s.place) ||
        !Array.isArray(s.requires) ||
        !s.requires.every(
          (v: number) => Number.isInteger(v) && v >= 0 && v < i,
        ) ||
        !Array.isArray(s.documents) ||
        !s.documents.every(valid)
      )
        throw Error();
      return {
        id: "ai" + i,
        name: s.task,
        place: s.place,
        requires: s.requires.map((v: number) => "ai" + v),
        documents: s.documents,
        open: 540,
        close: 1020,
        travel: 20,
        delay: 0,
        duration: 30,
        weekdays: [1, 2, 3, 4, 5],
      };
    });
    return steps;
  } finally {
    session.destroy();
  }
}
