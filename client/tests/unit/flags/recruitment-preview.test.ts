/** @jest-environment node */

import { isRecruitmentPreviewEnabled } from "@/shared/lib/flags/recruitment-preview";
import { isWebRedesignEnabled } from "@/shared/lib/flags/web-redesign";

jest.mock("@/shared/lib/flags/web-redesign", () => ({ isWebRedesignEnabled: jest.fn() }));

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
  jest.mocked(isWebRedesignEnabled).mockResolvedValue(true);

  await expect(isRecruitmentPreviewEnabled()).resolves.toBe(false);
  expect(isWebRedesignEnabled).not.toHaveBeenCalled();
});

it.each([true, false])("uses the Web-Redesign decision (%s) on preview deployments", async (enabled) => {
  process.env.VERCEL_ENV = "preview";
  jest.mocked(isWebRedesignEnabled).mockResolvedValue(enabled);

  await expect(isRecruitmentPreviewEnabled()).resolves.toBe(enabled);
  expect(isWebRedesignEnabled).toHaveBeenCalledTimes(1);
});

it("uses Web-Redesign in local development", async () => {
  process.env = { ...process.env, NODE_ENV: "development" };
  jest.mocked(isWebRedesignEnabled).mockResolvedValue(true);

  await expect(isRecruitmentPreviewEnabled()).resolves.toBe(true);
  expect(isWebRedesignEnabled).toHaveBeenCalledTimes(1);
});
