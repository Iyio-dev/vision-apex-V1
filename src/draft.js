import { validate } from "./backup.js";
import { newPlan } from "./pillars.js";
export const key = "vision64.2027.v1";
export const prompts = [
  [
    "What is your main vision for 2027?",
    "Give your year a direction in your own words. A short sentence is enough.",
  ],
  [
    "Why does this vision matter to you?",
    "Think about what makes this year important to you personally.",
  ],
  [
    "Who do you want to become?",
    "Picture yourself in December 2027. What would be different about you?",
  ],
  [
    "What would you change from 2026?",
    "Consider a habit, decision or pattern you want to leave behind.",
  ],
];
export const blank = () => ({
  pillars: newPlan(),
  answers: prompts.map(() => ""),
  step: 0,
  confirmed: false,
});
export function validVision(s) {
  return !!s.trim();
}
export function edit(draft, index, value) {
  const answers = [...draft.answers];
  answers[index] = value;
  return { ...draft, answers, confirmed: false };
}
export function restore() {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return { draft: blank() };
    return { draft: validate(JSON.parse(raw)), raw };
  } catch {
    return { draft: blank(), blocked: true };
  }
}
