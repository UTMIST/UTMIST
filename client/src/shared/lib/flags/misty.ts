import { evaluateFlag } from "./server";

export async function isMistyLinkingEnabled(): Promise<boolean> {
  return (await evaluateFlag("MISTMatch")) || evaluateFlag("CMS-Access");
}
