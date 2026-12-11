// Copyright (c) 2026 Penelope Rose. MIT License.

import { connectHost, HostRequestError } from "@openchamber/sdk";
import { applyHostReady } from "@openchamber/sdk/ui";

const host = connectHost();
const status = document.querySelector("#status");
const detail = document.querySelector("#detail");
const button = document.querySelector("#check");
if (!(status instanceof HTMLElement) || !(detail instanceof HTMLElement) || !(button instanceof HTMLButtonElement)) {
  throw new Error("panel markup is missing");
}

const show = (line: string, extra = ""): void => {
  status.textContent = line;
  detail.textContent = extra;
};

const check = async (): Promise<void> => {
  button.disabled = true;
  show("Checking the service.");
  try {
    const health = await host.serviceRequest({ method: "GET", path: "/health" });
    const state = await host.serviceStatus();
    const ready = state.status === "ready" && health.status === 200;
    show(ready ? "Service is ready." : `Service is ${state.status}.`, `HTTP ${health.status}`);
  } catch (error) {
    const text = error instanceof HostRequestError ? `${error.code}: ${error.message}` : String(error);
    show("Service did not answer.", text);
  } finally {
    button.disabled = false;
  }
};

button.addEventListener("click", () => {
  void check();
});

host.onReady((ctx) => {
  applyHostReady(ctx, document.documentElement);
  void check();
});
