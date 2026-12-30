import { parsePublicAddress } from "../config/address.ts";
import { portSchema } from "../config/options.ts";
import type { Options, Reach } from "../config/options.ts";

export type Step = "domain" | "port" | "reach";

/** What setup knows so far. Steps that the command line already answered are never asked. */
export interface SetupState {
  /** The steps answered here, oldest first. */
  answered: readonly Step[];
  options: Options;
  problem: string | null;
}

export type Answer =
  | { step: "domain" | "port"; text: string }
  | { reach: Reach; step: "reach" };

export const startSetup = (options: Options): SetupState => ({
  answered: [],
  options,
  problem: null,
});

/** The next question; `null` when there are none left. */
export const currentStep = ({ options }: SetupState): Step | null => {
  if (options.reach === null) {
    return "reach";
  }
  if (options.reach === "domain" && options.address === null) {
    return "domain";
  }
  return options.port === null ? "port" : null;
};

const withAnswer = (
  { answered, options }: SetupState,
  step: Step,
  change: Partial<Options>
): SetupState => ({
  answered: [...answered.filter((other) => other !== step), step],
  options: { ...options, ...change },
  problem: null,
});

/** Takes an answer, or says what is wrong with it. */
export const answerStep = (state: SetupState, answer: Answer): SetupState => {
  switch (answer.step) {
    case "reach": {
      return withAnswer(state, "reach", { reach: answer.reach });
    }
    case "domain": {
      const result = parsePublicAddress(answer.text);
      return "problem" in result
        ? { ...state, problem: result.problem }
        : withAnswer(state, "domain", { address: result.url });
    }
    case "port": {
      const result = portSchema.safeParse(answer.text);
      return result.success
        ? withAnswer(state, "port", { port: result.data })
        : { ...state, problem: result.error.issues[0]?.message ?? null };
    }
    default: {
      const unhandled: never = answer;
      throw new Error(`Unhandled answer: ${JSON.stringify(unhandled)}`);
    }
  }
};

const FORGET: Record<Step, Partial<Options>> = {
  domain: { address: null },
  port: { port: null },
  reach: { address: null, reach: null },
};

/** Asks the last question again. Does nothing at the first one. */
export const goBack = (state: SetupState): SetupState => {
  const last = state.answered.at(-1);
  return last === undefined
    ? state
    : {
        answered: state.answered.slice(0, -1),
        options: { ...state.options, ...FORGET[last] },
        problem: null,
      };
};

/** Asks for another port, also when it came from the command line. */
export const askForPort = (state: SetupState, problem: string): SetupState => ({
  answered: state.answered.filter((step) => step !== "port"),
  options: { ...state.options, port: null },
  problem,
});
