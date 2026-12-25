import { expect, test } from "bun:test";

import type { Task } from "@western/types/parent/window.d";

import { readTasks } from "./read-tasks.ts";

const NOW = 1_000_000;
/** The first job of a real queue, which has fractional times. */
const START = 1_798_114_320_152.719;
const END = 1_798_114_335_152.719;
const CLOCK = { now: NOW, serverTime: START / 1000 };
const stripTags = (html: string): string => html.replaceAll(/<[^>]*>/gu, "");

const task: Task = {
  data: {
    date_done: END,
    date_start: START,
    duration: 15,
    job: {
      groupid: 15,
      id: 199,
      level: 229,
      malus: 2760,
      name: "Jefuiește un căutător de aur",
      shortname: "rob_gold_digger",
    },
    job_points: 6184,
  },
  getIcon: () => "https://example.com/rob_gold_digger.png",
  getTitle: () => "Lucru: <b>Jefuiește un căutător de aur</b>",
  queueId: 20_982_115,
  type: "job",
  wayData: {},
};

test("reads a real job in real time, with a plain title", () => {
  const [read] = readTasks([task], CLOCK, stripTags) ?? [];
  expect(read).toMatchObject({
    iconUrl: "https://example.com/rob_gold_digger.png",
    job: {
      duration: 15,
      id: 199,
      name: "Jefuiește un căutător de aur",
      skillPoints: 6184,
    },
    queueId: 20_982_115,
    title: "Lucru: Jefuiește un căutător de aur",
    travelTime: 0,
    type: "job",
  });
  expect(read?.startsAt).toBeCloseTo(NOW, 0);
  expect(read?.endsAt).toBeCloseTo(NOW + 15_000, 0);
});

test("rounds a fractional duration, so its motivation cost is found", () => {
  const drifted = { ...task, data: { ...task.data, duration: 15.000244 } };
  expect(readTasks([drifted], CLOCK, stripTags)?.[0]?.job?.duration).toBe(15);
});

test("reads the travel time before a task", () => {
  const wayData = { date_done: START, date_start: START - 90_000, queueId: 1 };
  expect(
    readTasks([{ ...task, wayData }], CLOCK, stripTags)?.[0]?.travelTime
  ).toBe(90);
});

test("waits while a task isn't confirmed by the server", () => {
  const pending = { ...task, data: {}, queueId: 0 };
  expect(readTasks([task, pending], CLOCK, stripTags)).toBeNull();
});

test("an empty queue is a valid snapshot", () => {
  expect(readTasks([], CLOCK, stripTags)).toEqual([]);
});
