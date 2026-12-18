# AlphaFit Smart Motivation Engine

A standalone, rule-based Node.js engine that summarizes completed workout activity and creates personalized motivational messages. It uses no frontend, external services, machine learning, or external dataset.

## Run

Requires Node.js 18 or newer.

```powershell
npm start
npm test
npm run test:interactive
```

`npm start` runs the same engine for several realistic sample users and prints each structured result. Samples live in `data/sampleUsers.js`.

`npm run test:interactive` starts a terminal tester that collects a user's profile and activity, validates that the weekly count agrees with the selected last-workout date, and displays a readable report. It can run multiple profiles in one session. The tester builds sample workout records and passes them to the same `createMotivationEngine` function used by `npm start`; it does not have a separate message generator.

## Use the engine

```js
const { createMotivationEngine } = require('./src/motivationEngine');

const result = createMotivationEngine({
  userProfile: {
    fitness_goal: 'muscle_gain',
    fitness_level: 'intermediate',
    weekly_workout_goal: 3
  },
  workouts: [
    { date: '2026-06-15T18:00:00.000Z', status: 'completed', calories_burned: 320 }
  ],
  currentDateTime: '2026-06-17T15:00:00.000Z'
});
```

Workout dates may be strings, timestamps, or `Date` objects and can use `date`, `datetime`, or `workoutDate`. Records marked with a status other than `completed`, explicitly marked `completed: false`, invalid dates, and future-dated workouts are ignored. Calories are accepted as optional input and do not affect the rule-based calculations.

The result contains `motivation_message`, `weekly_workout_count`, `weekly_workout_goal`, `last_workout_date`, `days_since_last_workout`, `consecutive_consistent_weeks`, and `motivation_reason`. With no valid workout history, the last-workout date and days-since value are `null`. Missing or invalid fitness goal/level values use general-fitness/beginner defaults. An invalid weekly goal is returned as `0` and produces a prompt to set a valid goal.

## Message library and selection

`data/motivationalMessages.js` defines several positive templates in eight categories: weight loss, muscle gain, endurance, general fitness, workout completed, weekly goal achieved, consistency, and returning after a break. The engine pairs a goal-specific opener with one activity-specific sentence. That sentence includes the user's actual activity and a level-appropriate action, so the final message reads as one connected thought rather than three separate template fragments.

Selection follows the user's data: a break of at least seven calendar days gets a welcoming return message; meeting the current week's goal gets a celebration or, for a multi-week streak, consistency recognition; a workout completed today gets completion encouragement; and other cases receive weekly-progress, fresh-week, or first-workout encouragement. The optional `usedMessages` `Set` lets a caller avoid reusing exact templates across multiple engine calls in one run. `index.js` shares this set while displaying its sample users.

## Activity calculations

Weeks run Monday through Sunday in the machine's local time zone. Days since the last workout is the difference between local calendar dates, not elapsed 24-hour periods.

A consistent week meets the supplied weekly workout goal. If the current week has met the goal, it is included in the consecutive-week count. If it has not met the goal, the current week is treated as incomplete and excluded; streak counting starts from the previous calendar week and stops at the first week that missed the goal.

## Project structure

- `src/activityAnalyzer.js` — validates dates and calculates weekly counts, latest workout, days since workout, and streak.
- `src/messageGenerator.js` — chooses the relevant message categories and combines goal, activity, and level personalization.
- `src/motivationEngine.js` — public engine function, input defaults, and structured result.
- `data/motivationalMessages.js` — reusable motivational message library.
- `data/sampleUsers.js` — sample profiles and completed workout records.
- `index.js` — executable sample runner.
- `test/` — automated Node.js tests for activity calculations, message selection, and invalid inputs.
