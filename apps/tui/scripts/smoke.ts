/**
 * Tries the finished program as its users will: starts it, connects a team, and stops it.
 *
 *   bun run smoke                      dist/western-relay
 *   bun run smoke path/to/file
 *   bun run smoke --image name:tag     the Docker image
 */
import { parseArgs, stripVTControlCharacters } from "node:util";

import { parseMessage, serverMessageSchema } from "@western/relay/protocol";
import type { ClientMessage, ServerMessage } from "@western/relay/protocol";

import extension from "../../extension/package.json" with { type: "json" };

const TIMEOUT_MS = 20_000;
const POLL_MS = 50;
/** For the relay to notice who left, and to write whatever it would about its connections. */
const SETTLE_MS = 500;
const PORT = 38_471;
const TUI_PORT = PORT + 1;
const ROOM = "smoke-test-smoke-test-";
const BOX = "sealed";
const DOWN = "\u001B[B";
const ENTER = "\r";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { image: { type: "string" } },
});
const [
  program = `dist/western-relay${process.platform === "win32" ? ".exe" : ""}`,
] = positionals;
const { image } = values;

const check = (isRight: boolean, what: string): void => {
  if (!isRight) {
    throw new Error(`Failed: ${what}`);
  }
  process.stdout.write(`ok  ${what}\n`);
};

const waitFor = async (
  isDone: () => boolean,
  what: string,
  details: () => string = () => ""
): Promise<void> => {
  const end = Date.now() + TIMEOUT_MS;
  while (!isDone()) {
    if (Date.now() > end) {
      throw new Error(`Waited too long for ${what}\n${details()}`);
    }
    await Bun.sleep(POLL_MS);
  }
};

/** The command, on this computer or in a container that listens on `port` outside. */
const commandFor = (
  args: string[],
  port?: number,
  dockerFlags: string[] = []
): string[] =>
  image === undefined
    ? [program, ...args, ...(port === undefined ? [] : ["--port", `${port}`])]
    : [
        "docker",
        "run",
        "--rm",
        ...dockerFlags,
        ...(port === undefined ? [] : ["-p", `127.0.0.1:${port}:3000`]),
        image,
        ...args,
      ];

const addressOf = (port: number): string => `ws://127.0.0.1:${port}/relay`;

const connect = async (address: string) => {
  const received: (ServerMessage | null)[] = [];
  const socket = new WebSocket(address);
  socket.addEventListener("message", ({ data }) => {
    received.push(parseMessage(serverMessageSchema, data));
  });
  await waitFor(
    () => socket.readyState === WebSocket.OPEN,
    `a connection to ${address}`
  );
  return {
    close: () => {
      socket.close();
    },
    gets: async (type: ServerMessage["type"]): Promise<ServerMessage> => {
      const find = () => received.find((message) => message?.type === type);
      await waitFor(() => find() !== undefined, `the message "${type}"`);
      return find() as ServerMessage;
    },
    send: (message: ClientMessage) => {
      socket.send(JSON.stringify(message));
    },
  };
};

const playAsTeam = async (address: string): Promise<void> => {
  const first = await connect(address);
  first.send({ room: ROOM, type: "join" });
  await first.gets("welcome");
  const second = await connect(address);
  second.send({ room: ROOM, type: "join" });
  await first.gets("joined");
  second.send({ box: BOX, type: "publish" });
  const message = await first.gets("box");
  check(
    message.type === "box" && message.box === BOX,
    "a team shares its moves"
  );
  second.close();
  await first.gets("left");
  first.close();
};

const tryVersion = async (): Promise<void> => {
  const output = await new Response(
    Bun.spawn(commandFor(["--version"])).stdout
  ).text();
  check(output.trim() === extension.version, `--version is ${output.trim()}`);
};

const tryPlain = async (): Promise<void> => {
  const name = `western-relay-smoke-${process.pid}`;
  const relay = Bun.spawn(
    commandFor(["--local", "--no-tui"], PORT, ["--name", name]),
    { stderr: "pipe", stdout: "pipe" }
  );
  let output = "";
  const read = async (stream: ReadableStream<Uint8Array>): Promise<void> => {
    for await (const chunk of stream) {
      output += new TextDecoder().decode(chunk);
    }
  };
  void read(relay.stdout);
  void read(relay.stderr);
  await waitFor(
    () => output.includes("/relay\n"),
    "the relay to start",
    () => output
  );
  const start = output;

  const health = Bun.spawn(
    image === undefined
      ? [program, "health", "--port", `${PORT}`]
      : ["docker", "exec", name, "western-relay", "health"]
  );
  check((await health.exited) === 0, "health finds it");
  await playAsTeam(addressOf(PORT));
  await Bun.sleep(SETTLE_MS);
  check(output === start, "it writes nothing about the team");

  if (process.platform === "win32") {
    relay.kill();
    await relay.exited;
    return;
  }
  const stoppedAt = Date.now();
  if (image === undefined) {
    relay.kill("SIGTERM");
  } else {
    Bun.spawnSync(["docker", "stop", name]);
  }
  check(
    (await relay.exited) === 0 && Date.now() - stoppedAt < SETTLE_MS * 10,
    "it stops when told to"
  );
};

const tryTui = async (): Promise<void> => {
  let screen = "";
  const relay = Bun.spawn(commandFor([], TUI_PORT, ["-it"]), {
    env: { ...process.env, TERM: "xterm-256color" },
    terminal: {
      cols: 110,
      data: (_terminal, data) => {
        screen += new TextDecoder().decode(data);
      },
      rows: 32,
    },
  });
  const shows = async (text: string): Promise<void> => {
    await waitFor(
      () => stripVTControlCharacters(screen).includes(text),
      `"${text}" on the screen`,
      () => stripVTControlCharacters(screen).slice(-2000)
    );
    check(true, `the screen shows "${text}"`);
  };
  await shows("How will your team reach the relay?");
  // To the last one: only this computer.
  relay.terminal?.write(DOWN);
  await Bun.sleep(POLL_MS);
  relay.terminal?.write(DOWN);
  await Bun.sleep(POLL_MS);
  relay.terminal?.write(ENTER);
  // The port was given, so there is nothing else to ask.
  await shows("ws://localhost:");
  await playAsTeam(addressOf(TUI_PORT));
  // It asks first while someone is connected, also if they are just leaving.
  await Bun.sleep(SETTLE_MS);
  relay.terminal?.write("q");
  await waitFor(
    () => relay.exitCode !== null,
    "the relay to stop after q",
    () => stripVTControlCharacters(screen).slice(-2000)
  );
  check(relay.exitCode === 0, "q stops it");
};

await tryVersion();
await tryPlain();
if (process.platform === "win32") {
  process.stdout.write("--  the TUI: Windows has no pseudo-terminal here\n");
} else {
  await tryTui();
}
process.exit(0);
