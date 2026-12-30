// Each topic pairs an open question with optional phrases, never defaults.
const topics = {
  Discipline: [
    "Where would consistency help most?",
    "Keeping a routine",
    "Starting on time",
    "Finishing tasks",
    "Reducing distractions",
  ],
  "Personal Growth": [
    "What would you like to develop?",
    "Confidence",
    "Self-awareness",
    "Learning",
    "Resilience",
  ],
  "Spiritual Life": [
    "Which practices matter to you?",
    "Reflection",
    "Prayer",
    "Study",
    "Community",
    "Meditation",
  ],
  Academics: [
    "What would help your studies?",
    "Exam preparation",
    "Study consistency",
    "Difficult subjects",
    "Time management",
  ],
  Finance: [
    "What would you like to work on with money?",
    "Budgeting",
    "Saving",
    "Tracking spending",
    "Earning income",
  ],
  Health: [
    "What area of wellbeing matters most?",
    "Movement",
    "Sleep",
    "Meals",
    "Rest",
  ],
  Career: [
    "What would move your career forward?",
    "Portfolio",
    "Applications",
    "Networking",
    "Work experience",
  ],
  Entrepreneurship: [
    "What does your business need most?",
    "Understanding customers",
    "Building a product",
    "Finding customers",
    "Keeping customers",
  ],
  Relationships: [
    "How would you like to connect?",
    "Listening",
    "Quality time",
    "Staying in touch",
    "Setting boundaries",
  ],
  Reading: [
    "What would you like to get from reading?",
    "Enjoyment",
    "Learning",
    "Finishing books",
    "Taking notes",
  ],
  Leadership: [
    "What would you like to practise as a leader?",
    "Delegating",
    "Mentoring",
    "Decision making",
    "Giving feedback",
  ],
  Impact: [
    "How would you like to contribute?",
    "Volunteering",
    "Teaching",
    "Supporting a cause",
    "Community projects",
  ],
  Creativity: [
    "What would you like to make space for?",
    "Writing",
    "Design",
    "Music",
    "Art",
  ],
  Communication: [
    "Which skill would you like to strengthen?",
    "Speaking",
    "Writing",
    "Listening",
    "Presenting",
  ],
  Family: [
    "What would you like to prioritise with family?",
    "Shared time",
    "Regular calls",
    "Shared responsibilities",
    "Celebrations",
  ],
  Skills: [
    "How would you like to build your skills?",
    "Practice",
    "A course",
    "A project",
    "Feedback",
  ],
  "Mental Wellbeing": [
    "What would you like more room for?",
    "Quiet time",
    "Rest",
    "Journaling",
    "Connection",
  ],
  Productivity: [
    "What would make your week easier?",
    "Planning",
    "Focus time",
    "Prioritising",
    "Reviewing progress",
  ],
};

const aliases = [
  [
    /\b(academics?|jupeb|waec|jamb|exams?|study|studies|school|education)\b/i,
    "Academics",
  ],
  [/\b(faith|religion|spiritual|spirituality)\b/i, "Spiritual Life"],
  [/\b(business|startup|entrepreneurship)\b/i, "Entrepreneurship"],
  [/\b(mental health|mental wellbeing)\b/i, "Mental Wellbeing"],
  [/\b(health|fitness|exercise)\b/i, "Health"],
  [/\b(skills?|coding|programming|software)\b/i, "Skills"],
  [/\b(money|finances?|savings?)\b/i, "Finance"],
  [/\b(growth|self improvement)\b/i, "Personal Growth"],
];
const normal = (value) =>
  value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
// Match complete phrases, so "start" never counts as choosing "Art".
const mentions = (text, phrase) =>
  (" " + normal(text).replace(/[^\p{L}\p{N}]+/gu, " ") + " ").includes(
    " " + normal(phrase).replace(/[^\p{L}\p{N}]+/gu, " ") + " ",
  );
export const timeOptions = [
  "10 minutes a week",
  "30 minutes a week",
  "1 hour a week",
  "2 hours a week",
];

export function questions(pillar, answers) {
  const title = normal(pillar.title);
  const topic =
    Object.keys(topics).find((key) => normal(key) === title) ??
    aliases.find(([pattern]) => pattern.test(title))?.[1];
  const known = normal([title, ...answers, pillar.detail].join(" "));
  const [prompt, ...choices] = topic
    ? topics[topic]
    : [
        `What would you like to do for “${pillar.title.trim()}”?`,
        "Start a habit",
        "Practise regularly",
        "Complete a project",
        "Reach a milestone",
      ];
  if (topic === "Spiritual Life" && /\b(bible|scripture)\b/.test(known))
    choices.push("Bible study", "Scripture memorisation");
  let detailPrompt = "What would a small first step look like?";
  if (topic === "Academics")
    detailPrompt =
      /\b(maths?|mathematics|physics|english|chemistry|biology|computer science)\b/.test(
        known,
      )
        ? "Which topic needs the most practice?"
        : "Which subject or topic needs attention?";
  if (topic === "Entrepreneurship")
    detailPrompt = /\b(students?|clients?|teachers?|parents?|founders?)\b/.test(
      known,
    )
      ? "What need would you like to meet?"
      : "Who would you like to serve?";
  // A duration in another part of the vision may belong to a different pillar.
  const related = answers
    .flatMap((a) => a.split(/[.!?;\n]/))
    .filter((part) => mentions(part, title));
  const hasTime = /\b\d+\s*(minutes?|mins?|hours?|hrs?|h)\b/.test(
    normal([pillar.detail, title, ...related].join(" ")),
  );
  return {
    prompt,
    choices: choices.filter(
      (c) => !mentions(known, c) || hasLine(pillar.detail, c),
    ),
    detailPrompt: pillar.detail.trim() ? "Your notes" : detailPrompt,
    askTime: !hasTime,
  };
}

export function hasLine(notes, option) {
  return notes.split("\n").some((line) => line === option);
}
export function toggleLine(notes, option) {
  if (hasLine(notes, option))
    return notes
      .split("\n")
      .filter((line) => line !== option)
      .join("\n");
  return notes ? notes + "\n" + option : option;
}
