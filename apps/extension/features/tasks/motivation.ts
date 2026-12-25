import type { GameCall } from "@western/proxy/game-call-schema";
import { z } from "zod";

const PERCENT = 100;

/** The game sometimes sends numbers as strings. */
const numeric = z
  .union([z.number(), z.string().min(1)])
  .pipe(z.coerce.number());

const jobSchema = z.object({
  /** Without readable costs the motivation itself is still worth keeping. */
  durations: z.array(z.object({ cost: numeric, duration: numeric })).catch([]),
  /** From 0 to 1. */
  motivation: numeric,
});

const jobWindowSchema = jobSchema.extend({ id: numeric });
const jobListSchema = z.object({ jobs: z.record(z.string(), z.unknown()) });

export interface MotivationReading {
  /** The motivation a job uses up, in percent points, by its duration in seconds. */
  costs: Record<string, number>;
  jobId: number;
  /** Percent. */
  value: number;
}

const toReading = (
  jobId: number,
  { durations, motivation }: z.infer<typeof jobSchema>
): MotivationReading => ({
  costs: Object.fromEntries(
    durations.map(({ cost, duration }) => [String(duration), cost])
  ),
  jobId,
  value: Math.min(PERCENT, Math.max(0, Math.round(motivation * PERCENT))),
});

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const readJobList = (body: unknown): MotivationReading[] => {
  const list = jobListSchema.safeParse(body);
  if (!list.success) {
    return [];
  }
  return Object.entries(list.data.jobs).flatMap(([id, value]) => {
    const job = jobSchema.safeParse(value);
    return job.success ? [toReading(Number(id), job.data)] : [];
  });
};

/** The motivation in the two answers that have it: a job's window and the list of all jobs. */
export const readMotivations = (call: GameCall): MotivationReading[] => {
  if (call.window === "job" && call.mode === "job") {
    const job = jobWindowSchema.safeParse(parseJson(call.response));
    return job.success ? [toReading(job.data.id, job.data)] : [];
  }
  if (call.window === "work" && call.mode === "index") {
    return readJobList(parseJson(call.response));
  }
  return [];
};
