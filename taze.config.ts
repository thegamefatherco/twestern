import { defineConfig } from "taze";

export default defineConfig({
  all: false,
  concurrency: 30,
  global: true,
  group: false,
  includeLocked: true,
  install: true,
  interactive: true,
  maturityPeriod: 3,
  mode: "latest",
  nodecompat: true,
  peer: true,
  recursive: true,
  sort: "time-asc",
  write: true,
});
