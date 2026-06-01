#!/usr/bin/env node
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const restartDelayMs = 1000;
const pnpmCommand = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const storybookArgs = ["--filter", "@runsheet/dashboard", "storybook"];
const signalExitCodes = {
  SIGINT: 130,
  SIGTERM: 143,
};

let child = null;
let restartTimer = null;
let stopping = false;
let receivedSignal = null;

const describeExit = (code, signal) => {
  if (signal) return `signal ${signal}`;
  if (code !== null) return `code ${code}`;
  return "an unknown status";
};

const scheduleRestart = (code, signal) => {
  console.error(
    `[storybook] exited with ${describeExit(
      code,
      signal,
    )}; restarting in ${restartDelayMs / 1000}s...`,
  );
  restartTimer = setTimeout(startStorybook, restartDelayMs);
};

const exitAfterStop = (code) => {
  process.exit(signalExitCodes[receivedSignal] ?? code ?? 0);
};

function startStorybook() {
  console.error("[storybook] starting dashboard Storybook...");

  child = spawn(pnpmCommand, storybookArgs, {
    cwd: repoRoot,
    stdio: "inherit",
  });

  child.once("error", (error) => {
    if (!stopping) {
      console.error(`[storybook] failed to start: ${error.message}`);
    }
  });

  child.once("close", (code, signal) => {
    child = null;

    if (stopping) {
      exitAfterStop(code);
      return;
    }

    scheduleRestart(code, signal);
  });
}

const stopStorybook = (signal) => {
  if (stopping) return;

  stopping = true;
  receivedSignal = signal;

  if (restartTimer) {
    clearTimeout(restartTimer);
    restartTimer = null;
  }

  if (child && !child.killed) {
    console.error(`[storybook] received ${signal}; stopping Storybook...`);
    child.kill(signal);
    return;
  }

  exitAfterStop(0);
};

process.on("SIGINT", () => stopStorybook("SIGINT"));
process.on("SIGTERM", () => stopStorybook("SIGTERM"));

startStorybook();
