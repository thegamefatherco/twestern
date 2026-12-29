import { expect, test } from "bun:test";

import { SAMPLE_PLAYER } from "@western/player/sample";
import type { PlayerSnapshot } from "@western/player/snapshot-schema";

import type { GameTask } from "../tasks/messages.ts";
import type { TasksUpdate } from "../tasks/state.ts";
import type { UpcomingBattle } from "../upcoming-battles/state.ts";
import type { AlertRule, EventAlertKind, ValueAlertKind } from "./rules.ts";
import { EMPTY_ALERT_STATE, updateAlerts } from "./update-alerts.ts";
import type { AlertChange, AlertState } from "./update-alerts.ts";

const JOB_ID = 7;

const valueRule = (
  kind: ValueAlertKind,
  value: number,
  id: string = kind
): AlertRule => ({ id, isOn: true, kind, value });

const eventRule = (kind: EventAlertKind): AlertRule => ({
  id: kind,
  isOn: true,
  kind,
});

const playerWith = (change: Partial<PlayerSnapshot>): AlertChange => ({
  player: { ...SAMPLE_PLAYER, ...change },
  type: "player",
});

const FISHING: GameTask = {
  endsAt: 1,
  iconUrl: "https://example.com/job.png",
  job: { duration: 3600, id: JOB_ID, name: "Fishing", skillPoints: 1 },
  queueId: 1,
  startsAt: 0,
  title: "Fishing",
  travelTime: 0,
  type: "job",
};

const tasksWith = (
  motivation: number,
  update: Partial<TasksUpdate> = {},
  tasks: GameTask[] = [FISHING]
): AlertChange => ({
  type: "tasks",
  update: {
    finished: [],
    isQueueEmptied: false,
    state: {
      motivations: { [JOB_ID]: { at: 0, costs: {}, value: motivation } },
      tasks,
    },
    ...update,
  },
});

/** The keys reported for each change, one after another. */
const firedBy = (
  rules: readonly AlertRule[],
  changes: readonly AlertChange[]
): string[][] => {
  let state: AlertState = EMPTY_ALERT_STATE;
  return changes.map((change) => {
    const update = updateAlerts(state, rules, change);
    ({ state } = update);
    return update.alerts.map(({ key }) => key);
  });
};

const gauge = (current: number) => ({ current, max: 200 });

test("each stat alert fires at its boundary", () => {
  const cases: [ValueAlertKind, AlertChange, AlertChange][] = [
    ["cash-reaches", playerWith({ cash: 57 }), playerWith({ cash: 56 })],
    [
      "energy-below",
      playerWith({ energy: gauge(113) }),
      playerWith({ energy: gauge(114) }),
    ],
    [
      "energy-reaches",
      playerWith({ energy: gauge(114) }),
      playerWith({ energy: gauge(113) }),
    ],
    [
      "health-below",
      playerWith({ health: gauge(113) }),
      playerWith({ health: gauge(114) }),
    ],
    [
      "health-reaches",
      playerWith({ health: gauge(114) }),
      playerWith({ health: gauge(113) }),
    ],
  ];
  for (const [kind, met, unmet] of cases) {
    const rules = [valueRule(kind, 57)];
    expect(firedBy(rules, [met])).toEqual([[kind]]);
    expect(firedBy(rules, [unmet])).toEqual([[]]);
  }
});

test("a stat alert fires once, and again after the stat was back", () => {
  const changes = [1000, 1500, 999, 1000].map((cash) => playerWith({ cash }));
  expect(firedBy([valueRule("cash-reaches", 1000)], changes)).toEqual([
    ["cash-reaches"],
    [],
    [],
    ["cash-reaches"],
  ]);
});

test("alerts of the same kind are reported separately", () => {
  const rules = [
    valueRule("cash-reaches", 100, "small"),
    valueRule("cash-reaches", 1000, "big"),
  ];
  const changes = [100, 1000].map((cash) => playerWith({ cash }));
  expect(firedBy(rules, changes)).toEqual([["small"], ["big"]]);
  expect(firedBy(rules, changes.slice(1))).toEqual([["small", "big"]]);
});

test("an unknown maximum neither fires nor re-arms", () => {
  const rules = [
    valueRule("health-below", 50),
    valueRule("health-reaches", 50),
  ];
  const unknown = playerWith({ health: { current: 0, max: 0 } });
  const low = playerWith({ health: { current: 1, max: 100 } });
  expect(firedBy(rules, [unknown, low, unknown, low])).toEqual([
    [],
    ["health-below"],
    [],
    [],
  ]);
});

test("low motivation fires once per job, and again after it recovered", () => {
  const rules = [valueRule("motivation-below", 75)];
  const key = `motivation-below:${JOB_ID}`;
  expect(
    firedBy(rules, [
      tasksWith(75),
      tasksWith(74),
      tasksWith(60),
      tasksWith(75),
      tasksWith(74),
    ])
  ).toEqual([[], [key], [], [], [key]]);
});

test("a low job stays reported while it is out of the queue", () => {
  const rules = [valueRule("motivation-below", 75)];
  const key = `motivation-below:${JOB_ID}`;
  expect(
    firedBy(rules, [tasksWith(60), tasksWith(60, {}, []), tasksWith(60)])
  ).toEqual([[key], [], []]);
  expect(firedBy(rules, [tasksWith(60, {}, [])])).toEqual([[]]);
});

test("the last job can end the queue and the motivation at once", () => {
  const rules = [eventRule("empty-queue"), valueRule("motivation-below", 75)];
  const last = { finished: [FISHING], isQueueEmptied: true };
  expect(firedBy(rules, [tasksWith(60, last, [])])).toEqual([
    ["empty-queue", `motivation-below:${JOB_ID}`],
  ]);
});

test("an empty queue fires each time it empties", () => {
  const emptied = tasksWith(100, { isQueueEmptied: true }, []);
  const stillEmpty = tasksWith(100, {}, []);
  expect(
    firedBy([eventRule("empty-queue")], [emptied, stillEmpty, emptied])
  ).toEqual([["empty-queue"], [], ["empty-queue"]]);
});

const MINUTE = 60_000;
const START = 100 * MINUTE;

const BATTLE: UpcomingBattle = {
  fortId: 12,
  name: "Alamo",
  side: "attack",
  startsAt: START,
};

const battlesAt = (
  now: number,
  state: UpcomingBattle[] = [BATTLE],
  added: UpcomingBattle[] = []
): AlertChange => ({ now, type: "battles", update: { added, state } });

test("a fort battle is reported once, from its minutes before until the start", () => {
  const rules = [valueRule("fort-battle-starts", 60)];
  const key = `fort-battle-starts:12:${START}`;
  expect(
    firedBy(rules, [
      battlesAt(START - 60 * MINUTE - 1),
      battlesAt(START - 60 * MINUTE),
      battlesAt(START - 5 * MINUTE),
      battlesAt(START),
    ])
  ).toEqual([[], [key], [], []]);
  expect(firedBy(rules, [battlesAt(START)])).toEqual([[]]);
});

test("reminders for the same battle are reported separately", () => {
  const rules = [
    valueRule("fort-battle-starts", 60, "early"),
    valueRule("fort-battle-starts", 10, "late"),
  ];
  expect(
    firedBy(rules, [
      battlesAt(START - 60 * MINUTE),
      battlesAt(START - 10 * MINUTE),
    ])
  ).toEqual([[`early:12:${START}`], [`late:12:${START}`]]);
});

test("a battle that is moved is reported again", () => {
  const rules = [valueRule("fort-battle-starts", 60)];
  const moved = { ...BATTLE, startsAt: START + 10 * MINUTE };
  const now = START - 50 * MINUTE;
  expect(firedBy(rules, [battlesAt(now), battlesAt(now, [moved])])).toEqual([
    [`fort-battle-starts:12:${START}`],
    [`fort-battle-starts:12:${moved.startsAt}`],
  ]);
});

test("other changes don't repeat a fort battle's reminder", () => {
  const rules = [valueRule("fort-battle-starts", 60)];
  const now = START - 5 * MINUTE;
  expect(
    firedBy(rules, [
      battlesAt(now),
      tasksWith(60),
      playerWith({}),
      battlesAt(now),
    ])
  ).toEqual([[`fort-battle-starts:12:${START}`], [], [], []]);
});

test("each new fort battle is reported, but not those already known", () => {
  const other = { ...BATTLE, fortId: 13 };
  expect(
    firedBy(
      [eventRule("fort-battle-found")],
      [battlesAt(0, [BATTLE, other], [BATTLE, other]), battlesAt(0)]
    )
  ).toEqual([["fort-battle-found:12", "fort-battle-found:13"], []]);
});

test("a change doesn't re-arm the alerts it says nothing about", () => {
  const rules = [
    valueRule("cash-reaches", 100),
    valueRule("motivation-below", 75),
  ];
  const rich = playerWith({ cash: 100 });
  expect(
    firedBy(rules, [rich, tasksWith(60), rich, tasksWith(60)]).slice(2)
  ).toEqual([[], []]);
});

test("an alert that is off stays silent, and reports afresh when on again", () => {
  const rule = valueRule("cash-reaches", 100);
  const rich = playerWith({ cash: 100 });
  const reported = updateAlerts(EMPTY_ALERT_STATE, [rule], rich);
  const off = updateAlerts(reported.state, [{ ...rule, isOn: false }], rich);
  expect(off.alerts).toEqual([]);
  expect(updateAlerts(off.state, [rule], rich).alerts).toHaveLength(1);
});

test("a deleted alert leaves nothing behind", () => {
  const rich = playerWith({ cash: 100 });
  const rules = [valueRule("cash-reaches", 100)];
  const { state } = updateAlerts(EMPTY_ALERT_STATE, rules, rich);
  expect(updateAlerts(state, [], rich).state.firedKeys).toEqual([]);
});

test("a level-up fires, but not on first sight or from an outdated tab", () => {
  const changes = [10, 11, 10, 11, 12].map((level) => playerWith({ level }));
  expect(firedBy([eventRule("level-up")], changes)).toEqual([
    [],
    ["level-up"],
    [],
    [],
    ["level-up"],
  ]);
});

test("another character with a higher level is not a level-up", () => {
  const changes = [
    playerWith({ id: 1, level: 10 }),
    playerWith({ id: 2, level: 50 }),
    playerWith({ id: 2, level: 51 }),
  ];
  expect(firedBy([eventRule("level-up")], changes)).toEqual([
    [],
    [],
    ["level-up"],
  ]);
});

test("an alert carries the sound of its rule", () => {
  const rules: AlertRule[] = [
    { ...valueRule("cash-reaches", 100, "loud"), soundId: "bell" },
    valueRule("cash-reaches", 100, "plain"),
  ];
  const { alerts } = updateAlerts(
    EMPTY_ALERT_STATE,
    rules,
    playerWith({ cash: 100 })
  );
  expect(alerts.map(({ soundId }) => soundId)).toEqual(["bell", undefined]);
});
