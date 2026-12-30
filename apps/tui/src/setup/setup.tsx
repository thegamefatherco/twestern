import { useKeyboard } from "@opentui/react";
import { useState } from "react";

import { Select } from "@/components/ui/select";
import type { SelectOption } from "@/components/ui/select";
import { SetupFlow } from "@/components/ui/setup-flow";
import { TextInput } from "@/components/ui/text-input";

import { DEFAULT_PORT } from "../config/options.ts";
import type { Options, Reach } from "../config/options.ts";
import { answerStep, currentStep, goBack } from "./state.ts";
import type { Answer, SetupState, Step } from "./state.ts";

const PORT_WIDTH = 12;

const REACH_LABELS: Record<Reach, string> = {
  domain: "My own domain",
  local: "Only this computer",
  tunnel: "A free Cloudflare tunnel",
};

const QUESTIONS: Record<Step, string> = {
  domain: "Which domain leads to this relay?",
  port: "Which port should the relay use?",
  reach: "How will your team reach the relay?",
};

const reachOptions = (hasTunnel: boolean): SelectOption<Reach>[] => [
  {
    hint: hasTunnel
      ? "Ready in seconds, without a domain. The address changes with each start."
      : "Needs cloudflared. Install it, then start again: developers.cloudflare.com/tunnel/downloads",
    isDisabled: !hasTunnel,
    label: REACH_LABELS.tunnel,
    value: "tunnel",
  },
  {
    hint: "For a server with a proxy that has a certificate, such as Caddy or nginx.",
    label: REACH_LABELS.domain,
    value: "domain",
  },
  {
    hint: "To try it out. Your teammates can't connect.",
    label: REACH_LABELS.local,
    value: "local",
  },
];

const answerText = (step: Step, options: Options): string => {
  switch (step) {
    case "domain": {
      return options.address ?? "";
    }
    case "port": {
      return `Port ${options.port ?? DEFAULT_PORT}`;
    }
    case "reach": {
      return options.reach === null ? "" : REACH_LABELS[options.reach];
    }
    default: {
      const unhandled: never = step;
      throw new Error(`Unhandled step: ${String(unhandled)}`);
    }
  }
};

interface QuestionProps {
  hasTunnel: boolean;
  onAnswer: (answer: Answer) => void;
  problem: string | null;
  step: Step;
}

const Question = ({ hasTunnel, onAnswer, problem, step }: QuestionProps) => {
  switch (step) {
    case "reach": {
      return (
        <Select
          onSubmit={(reach) => {
            onAnswer({ reach, step });
          }}
          options={reachOptions(hasTunnel)}
        />
      );
    }
    case "domain": {
      return (
        <TextInput
          error={problem}
          onSubmit={(text) => {
            onAnswer({ step, text });
          }}
          placeholder="relay.example.com"
        />
      );
    }
    case "port": {
      return (
        <TextInput
          error={problem}
          initialValue={String(DEFAULT_PORT)}
          onSubmit={(text) => {
            onAnswer({ step, text });
          }}
          width={PORT_WIDTH}
        />
      );
    }
    default: {
      const unhandled: never = step;
      throw new Error(`Unhandled step: ${String(unhandled)}`);
    }
  }
};

export interface SetupProps {
  hasTunnel: boolean;
  /** With the first state in which nothing is left to ask. */
  onDone: (state: SetupState) => void;
  start: SetupState;
}

/** Asks what the command line didn't say, one question at a time. */
export const Setup = ({ hasTunnel, onDone, start }: SetupProps) => {
  const [state, setState] = useState(start);
  const step = currentStep(state);

  useKeyboard(({ name }) => {
    if (name === "escape") {
      setState(goBack);
    }
  });

  const answer = (next: Answer): void => {
    const answered = answerStep(state, next);
    setState(answered);
    if (currentStep(answered) === null) {
      onDone(answered);
    }
  };

  return (
    <SetupFlow>
      {state.answered.map((done) => (
        <SetupFlow.Step
          key={done}
          status="done"
          title={answerText(done, state.options)}
        />
      ))}
      {step === null ? null : (
        <SetupFlow.Step key={step} status="active" title={QUESTIONS[step]}>
          <Question
            hasTunnel={hasTunnel}
            onAnswer={answer}
            problem={state.problem}
            step={step}
          />
        </SetupFlow.Step>
      )}
    </SetupFlow>
  );
};
