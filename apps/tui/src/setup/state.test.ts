import { expect, test } from "bun:test";

import type { Options } from "../config/options.ts";
import {
  answerStep,
  askForPort,
  currentStep,
  goBack,
  startSetup,
} from "./state.ts";
import type { Answer, SetupState } from "./state.ts";

const OPTIONS: Options = {
  address: null,
  host: "127.0.0.1",
  maxConnections: 10,
  port: null,
  reach: null,
  shouldShowTui: true,
};

const answerAll = (start: SetupState, ...answers: Answer[]): SetupState => {
  let state = start;
  for (const answer of answers) {
    state = answerStep(state, answer);
  }
  return state;
};

test("asks for the domain only when there is one", () => {
  const start = startSetup(OPTIONS);
  expect(currentStep(start)).toBe("reach");
  expect(
    currentStep(answerStep(start, { reach: "tunnel", step: "reach" }))
  ).toBe("port");
  expect(
    currentStep(answerStep(start, { reach: "domain", step: "reach" }))
  ).toBe("domain");
});

test("ends with everything answered", () => {
  const done = answerAll(
    startSetup(OPTIONS),
    { reach: "domain", step: "reach" },
    { step: "domain", text: "example.com" },
    { step: "port", text: "8080" }
  );
  expect(currentStep(done)).toBeNull();
  expect(done.options).toMatchObject({
    address: "wss://example.com/relay",
    port: 8080,
    reach: "domain",
  });
});

test("skips what the command line said", () => {
  const state = answerStep(startSetup({ ...OPTIONS, port: 3000 }), {
    reach: "local",
    step: "reach",
  });
  expect(currentStep(state)).toBeNull();
});

test("a wrong answer keeps the question", () => {
  const state = answerStep(startSetup({ ...OPTIONS, reach: "local" }), {
    step: "port",
    text: "99999",
  });
  expect(currentStep(state)).toBe("port");
  expect(state.problem).toContain("from 1 to 65535");
});

test("goes back one question at a time, and no further than the first", () => {
  let state = answerAll(
    startSetup(OPTIONS),
    { reach: "domain", step: "reach" },
    { step: "domain", text: "example.com" }
  );
  state = goBack(state);
  expect(currentStep(state)).toBe("domain");
  state = goBack(state);
  expect(state).toEqual(startSetup(OPTIONS));
  expect(goBack(state)).toBe(state);
});

test("asks for another port, also when the command line had one", () => {
  const state = askForPort(
    startSetup({ ...OPTIONS, port: 3000, reach: "local" }),
    "Taken."
  );
  expect(currentStep(state)).toBe("port");
  expect(state.problem).toBe("Taken.");
});
