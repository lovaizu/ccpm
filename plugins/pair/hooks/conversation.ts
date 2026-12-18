// What makes a session pair's conversation, and that it stays one across a reload and a resume.
import type { SkillPromptInput } from "claude-code";
import type { Engine } from "./kinds";

const IS_UP = { plugin: "pair", key: "isUp" } as const;

export type Called = "up" | "dn" | undefined;

export function calledOf(skill: SkillPromptInput): Called {
  if (skill.pluginName !== "pair") return undefined;
  const name = skill.skill.replace(/^pair:/, "");
  return name === "up" || name === "dn" ? name : undefined;
}

export async function isUp($: Engine): Promise<boolean> {
  return (await $.state.get(IS_UP)).value === true;
}

export async function markUp($: Engine, isUp: boolean): Promise<void> {
  await $.state.set(IS_UP, isUp, { lasts: "transcript" });
}
