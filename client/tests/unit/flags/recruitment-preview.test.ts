/** @jest-environment node */

import { isRecruitmentPreviewEnabled } from "@/shared/lib/flags/recruitment-preview";

import { evaluateFlag } from "@/shared/lib/flags/server";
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

it.each([undefined, "production"])("keeps recruitment previews off in production (%s)", async (environment) => {
  if (environment) process.env.VERCEL_ENV = environment;

  await expect(isRecruitmentPreviewEnabled()).resolves.toBe(false);
  expect(evaluateFlag).not.toHaveBeenCalled();
});

it.each([true, false])("uses the MISTMatch decision (%s) on preview deployments", async (enabled) => {
  process.env.VERCEL_ENV = "preview";
  jest.mocked(evaluateFlag).mockResolvedValue(enabled);

  await expect(isRecruitmentPreviewEnabled()).resolves.toBe(enabled);
  expect(evaluateFlag).toHaveBeenCalledWith("MISTMatch");
});

it("uses MISTMatch in local development", async () => {
  process.env = { ...process.env, NODE_ENV: "development" };
  jest.mocked(evaluateFlag).mockResolvedValue(true);
  await expect(isRecruitmentPreviewEnabled()).resolves.toBe(true);
  expect(evaluateFlag).toHaveBeenCalledWith("MISTMatch");
});
