import { blank } from "../src/draft.js";
import { emptyItem, emptySchedule, slots } from "../src/schedule.js";
const sample = [
  "Learning|Read 20 pages|Study a language|Review notes|Join a workshop|Practise recall|Visit the library|Teach a friend|Finish a course",
  "Wellbeing|Morning walk|Stretch at lunch|Pack a snack|Plan meals|Rest on Sundays|Ride a bike|Try a new recipe|Evening wind-down",
  "Creativity|Sketch outside|Write a story|Make a collage|Visit a gallery|Take portraits|Learn a song|Start a scrapbook|Paint a landscape",
  "Community|Volunteer locally|Meet a neighbour|Host a book swap|Plant a tree|Join a club|Tutor a student|Help at an event|Donate books",
  "Career|Refresh portfolio|Build a prototype|Ask for feedback|Find a mentor|Share a case study|Review progress|Attend a meetup|Write a proposal",
  "Family|Call home|Plan a picnic|Scan old photos|Cook together|Listen to stories|Send a postcard|Host game night|Visit relatives",
  "Adventure|Explore a trail|Plan a road trip|Learn map skills|See a sunrise|Visit a museum|Camp outdoors|Try kayaking|Keep a travel log",
  "Reflection|Write a journal|Set priorities|Take a quiet break|Record gratitude|Go offline|Review the week|Celebrate wins|Plan tomorrow",
];
export function example() {
  const d = blank();
  d.answers[0] = "A year of curiosity";
  d.step = 4;
  d.confirmed = true;
  d.pillars.finished = true;
  d.schedule = { ...emptySchedule(), budget: "900", finished: true };
  d.pillars.items.forEach((p, i) => {
    const [title, ...actions] = sample[i].split("|");
    Object.assign(p, { title, approved: true });
    slots(p.id).forEach(
      (k, j) =>
        (d.schedule.items[k] = {
          ...emptyItem(),
          text: actions[j],
          criterion: "Complete once",
          approved: true,
          period: "Weekly",
          days: [j % 7],
          minutes: "10",
        }),
    );
  });
  return d;
}
