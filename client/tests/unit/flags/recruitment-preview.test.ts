/** @jest-environment node */

import { connection } from "next/server";
import { isRecruitmentPreviewEnabled } from "@/shared/lib/flags/recruitment-preview";
import { evaluateFlag } from "@/shared/lib/flags/server";

jest.mock("next/server", () => ({ connection: jest.fn() }));
jest.mock("@/shared/lib/flags/server", () => ({ evaluateFlag: jest.fn() }));

const originalEnv = process.env;

beforeEach(() => {
  jest.resetAllMocks();
  process.env = { ...originalEnv, NODE_ENV: "production" };
  delete process.env.VERCEL_ENV;
});

afterEach(() => {
  process.env = originalEnv;
});

it.each([undefined, "production"])("keeps fixtures off in production (%s)", async (environment) => {
  if (environment) process.env.VERCEL_ENV = environment;
  jest.mocked(evaluateFlag).mockResolvedValue(true);

  await expect(isRecruitmentPreviewEnabled()).resolves.toBe(false);
  expect(connection).not.toHaveBeenCalled();
  expect(evaluateFlag).not.toHaveBeenCalled();
});

it.each([true, false])("uses the Vercel decision (%s) on preview deployments", async (enabled) => {
  process.env.VERCEL_ENV = "preview";
  jest.mocked(evaluateFlag).mockResolvedValue(enabled);

  await expect(isRecruitmentPreviewEnabled()).resolves.toBe(enabled);
  expect(connection).toHaveBeenCalled();
  expect(evaluateFlag).toHaveBeenCalledWith("Recruitment-Preview");
});

it("uses the same flag in local development", async () => {
  process.env = { ...process.env, NODE_ENV: "development" };
  jest.mocked(evaluateFlag).mockResolvedValue(true);

  await expect(isRecruitmentPreviewEnabled()).resolves.toBe(true);
  expect(evaluateFlag).toHaveBeenCalledWith("Recruitment-Preview");
});
