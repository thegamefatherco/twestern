import { expect, test } from "bun:test";

import type { GameCall } from "@western/proxy/game-call-schema";

import { readMotivations } from "./motivation.ts";

const JOB = { durations: [{ cost: 12, duration: 3600 }], motivation: 0.57 };

const callOf = (window: string, mode: string, body: unknown): GameCall => ({
  method: "POST",
  mode,
  response: JSON.stringify(body),
  status: 200,
  window,
});

test("reads a job's window", () => {
  expect(readMotivations(callOf("job", "job", { ...JOB, id: "7" }))).toEqual([
    { costs: { 3600: 12 }, jobId: 7, value: 57 },
  ]);
});

test("reads the jobs list, skipping malformed jobs", () => {
  const jobs = { 7: JOB, 8: { ...JOB, motivation: null } };
  expect(readMotivations(callOf("work", "index", { jobs }))).toEqual([
    { costs: { 3600: 12 }, jobId: 7, value: 57 },
  ]);
});

test("keeps the motivation of a job without readable costs", () => {
  const jobs = { 7: { motivation: 1 }, 8: { durations: "?", motivation: 0.5 } };
  expect(readMotivations(callOf("work", "index", { jobs }))).toEqual([
    { costs: {}, jobId: 7, value: 100 },
    { costs: {}, jobId: 8, value: 50 },
  ]);
});

test("ignores errors, broken bodies and other calls", () => {
  for (const call of [
    callOf("job", "job", { error: true, msg: "No" }),
    callOf("work", "index", { error: true, msg: "No" }),
    { ...callOf("job", "job", null), response: "<html>" },
    callOf("task", "get_tasks", { ...JOB, id: 7 }),
  ]) {
    expect(readMotivations(call)).toEqual([]);
  }
});
