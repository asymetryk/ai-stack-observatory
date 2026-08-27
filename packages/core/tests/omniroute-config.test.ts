import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_LLM_BASE_URL,
  DEFAULT_LLM_MODEL,
  omnirouteConfig,
} from "../src/analyze-llm.js";

const LLM_ENV = [
  "OMNIROUTE_API_KEY",
  "OPENAI_API_KEY",
  "OMNIROUTE_BASE_URL",
  "OMNIROUTE_MODEL",
] as const;

describe("omnirouteConfig", () => {
  let saved: Record<string, string | undefined>;

  beforeEach(() => {
    saved = Object.fromEntries(LLM_ENV.map((k) => [k, process.env[k]]));
    for (const k of LLM_ENV) delete process.env[k];
  });

  afterEach(() => {
    for (const k of LLM_ENV) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it("returns null when no API key is configured", () => {
    expect(omnirouteConfig()).toBeNull();
  });

  it("defaults an OPENAI_API_KEY user to the public OpenAI endpoint, never a private host", () => {
    process.env.OPENAI_API_KEY = "sk-test";
    const cfg = omnirouteConfig();
    expect(cfg).not.toBeNull();
    expect(cfg?.baseUrl).toBe(DEFAULT_LLM_BASE_URL);
    expect(cfg?.model).toBe(DEFAULT_LLM_MODEL);
    expect(cfg?.baseUrl).not.toMatch(/192\.168\./);
  });

  it("honors an explicit OpenAI-compatible router config and trims trailing slashes", () => {
    process.env.OMNIROUTE_API_KEY = "router-key";
    process.env.OMNIROUTE_BASE_URL = "https://router.example.com/v1/";
    process.env.OMNIROUTE_MODEL = "minimax/MiniMax-M3";
    const cfg = omnirouteConfig();
    expect(cfg?.baseUrl).toBe("https://router.example.com/v1");
    expect(cfg?.apiKey).toBe("router-key");
    expect(cfg?.model).toBe("minimax/MiniMax-M3");
  });

  it("falls back to the public default when OMNIROUTE_BASE_URL is blank", () => {
    process.env.OPENAI_API_KEY = "sk-test";
    process.env.OMNIROUTE_BASE_URL = "   ";
    expect(omnirouteConfig()?.baseUrl).toBe(DEFAULT_LLM_BASE_URL);
  });
});
