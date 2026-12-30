export const emptyPillar = (id) => ({
  id,
  title: "",
  detail: "",
  approved: false,
});
export const newPlan = () => ({
  items: Array.from({ length: 8 }, (_, i) => emptyPillar(i + 1)),
  active: null,
  finished: false,
});
const normal = (s) =>
  s.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
export function problem(items, item) {
  const name = normal(item.title);
  if (!name) return "Give this pillar a name.";
  if (items.some((p) => p.id !== item.id && normal(p.title) === name))
    return "This pillar already exists. Choose a different name.";
  return "";
}
export function ready(items) {
  return (
    items.length === 8 && items.every((p) => p.approved && !problem(items, p))
  );
}
export function validPlan(plan) {
  if (
    !plan ||
    !Array.isArray(plan.items) ||
    plan.items.length !== 8 ||
    typeof plan.finished !== "boolean"
  )
    return false;
  const ids = new Set();
  for (const p of plan.items) {
    if (
      !p ||
      !Number.isInteger(p.id) ||
      p.id < 1 ||
      p.id > 8 ||
      ids.has(p.id) ||
      typeof p.title !== "string" ||
      p.title.length > 80 ||
      typeof p.detail !== "string" ||
      p.detail.length > 400 ||
      typeof p.approved !== "boolean" ||
      (p.approved && !normal(p.title))
    )
      return false;
    ids.add(p.id);
  }
  const names = plan.items
    .filter((p) => p.approved)
    .map((p) => normal(p.title));
  return (
    new Set(names).size === names.length &&
    (plan.active === null || ids.has(plan.active)) &&
    (!plan.finished || ready(plan.items))
  );
}
export function move(items, index, offset) {
  const to = index + offset;
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}
export function followUp(title, context) {
  const name = normal(title);
  const known = normal(title + " " + context);
  const topics = [
    [
      /\b(exams?|jupeb|waec|jamb|study|studies|education|academics?|school)\b/,
      /\b(subjects?|maths?|mathematics|physics|english|chemistry|biology|computer science)\b/,
      "Which subject or skill needs your attention first?",
    ],
    [
      /\b(business|startup|entrepreneurship|customers?|users?|sales)\b/,
      /\b(audience|students?|founders?|teachers?|parents?|clients?)\b/,
      "Who would you like to serve?",
    ],
    [
      /\b(faith|spiritual|religion)\b/,
      /\b(pray\w*|worship|meditat\w*|bible)\b/,
      "Which practice feels meaningful to you?",
    ],
    [
      /\b(fitness|health|running|exercise)\b/,
      /\b(walk\w*|run\w*|swim\w*|cycling|gym)\b/,
      "What activity would you enjoy repeating?",
    ],
    [
      /\b(programming|coding|software|technical|development)\b/,
      /\b(project|build|app|website)\b/,
      "What would you like to build or practise?",
    ],
  ];
  for (const [topic, answered, question] of topics)
    if (topic.test(name) && !answered.test(known)) return question;
  return (
    "What would a meaningful first step for “" + title.trim() + "” look like?"
  );
}

// Suggestions are labels only. Saved plans keep the user's exact spelling.
export const pillarChoices = [
  "Discipline",
  "Personal Growth",
  "Spiritual Life",
  "Academics",
  "Finance",
  "Health",
  "Career",
  "Entrepreneurship",
  "Relationships",
  "Reading",
  "Leadership",
  "Impact",
  "Creativity",
  "Communication",
  "Family",
  "Skills",
  "Mental Wellbeing",
  "Productivity",
];

export function matchingPillar(items, title) {
  return items.find((p) => normal(p.title) === normal(title));
}
export function firstEmpty(items) {
  return items.find((p) => !p.title && !p.detail);
}
