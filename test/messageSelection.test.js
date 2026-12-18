const test = require('node:test');
const assert = require('node:assert/strict');
const { motivationalMessages } = require('../data/motivationalMessages');
const { createMotivationEngine } = require('../src/motivationEngine');
const { getWeekStart } = require('../src/activityAnalyzer');

const now = new Date(2026, 5, 17, 15, 0, 0);

function profile(overrides) {
  return {
    fitness_goal: 'general_fitness',
    fitness_level: 'intermediate',
    weekly_workout_goal: 2,
    ...overrides
  };
}

function workoutOn(date) {
  return { date, status: 'completed' };
}

function dateInWeek(daysAfterMonday) {
  const date = getWeekStart(now);
  date.setDate(date.getDate() + daysAfterMonday);
  date.setHours(12, 0, 0, 0);
  return date;
}

function run(userProfile, workouts, random) {
  return createMotivationEngine({
    userProfile,
    workouts,
    currentDateTime: now
  }, { random: random || (() => 0) });
}

test('message library contains all eight requested categories with multiple choices', () => {
  const expectedCategories = [
    'weight_loss_motivation',
    'muscle_gain_motivation',
    'endurance_motivation',
    'general_fitness_motivation',
    'workout_completed_encouragement',
    'weekly_workout_goal_achieved',
    'consistency_motivation',
    'returning_after_workout_break'
  ];

  assert.deepEqual(Object.keys(motivationalMessages), expectedCategories);
  for (const messages of Object.values(motivationalMessages)) {
    assert.ok(messages.length >= 2);
    assert.ok(messages.every((message) => typeof message === 'string' && message.length > 40));
  }
});

test('personalizes the goal category for every supported fitness goal', () => {
  const cases = [
    ['weight_loss', 'weight-loss goal'],
    ['muscle_gain', 'muscle-gain goal'],
    ['endurance', 'Endurance grows'],
    ['general_fitness', 'Taking time for your fitness']
  ];

  for (const [fitnessGoal, expectedText] of cases) {
    const result = run(profile({ fitness_goal: fitnessGoal }), []);
    assert.ok(result.motivation_message.includes(expectedText), fitnessGoal);
  }
});

test('uses workout-completed encouragement when the user worked out today', () => {
  const result = run(profile(), [workoutOn(dateInWeek(2))]);

  assert.match(result.motivation_message, /completed a workout today/);
  assert.equal(result.weekly_workout_count, 1);
  assert.equal(result.days_since_last_workout, 0);
});

test('celebrates a weekly goal reached and includes its count', () => {
  const result = run(profile(), [
    workoutOn(dateInWeek(1)),
    workoutOn(dateInWeek(2))
  ]);

  assert.match(result.motivation_message, /weekly goal of 2 workouts/);
  assert.equal(result.weekly_workout_count, 2);
  assert.equal(result.consecutive_consistent_weeks, 1);
});

test('recognizes multiple consistent weeks', () => {
  const lastWeekMonday = new Date(getWeekStart(now));
  lastWeekMonday.setDate(lastWeekMonday.getDate() - 7);
  const lastWeekWorkout = new Date(lastWeekMonday);
  lastWeekWorkout.setDate(lastWeekWorkout.getDate() + 2);
  const result = run(profile(), [
    workoutOn(dateInWeek(1)),
    workoutOn(dateInWeek(2)),
    workoutOn(lastWeekMonday),
    workoutOn(lastWeekWorkout)
  ]);

  assert.match(result.motivation_message, /2 consecutive weeks/);
  assert.equal(result.consecutive_consistent_weeks, 2);
});

test('welcomes a user returning after a workout break', () => {
  const tenDaysAgo = new Date(now);
  tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
  const result = run(profile({ fitness_goal: 'endurance' }), [
    workoutOn(tenDaysAgo)
  ]);

  assert.match(result.motivation_message, /10 days away/);
  assert.equal(result.days_since_last_workout, 10);
});

test('uses current-week progress in consistency encouragement', () => {
  const result = run(profile(), [workoutOn(dateInWeek(1))]);

  assert.match(result.motivation_message, /1 of 2 workouts into the week/);
});

test('avoids repeating selected messages when the caller shares a run-level set', () => {
  const usedMessages = new Set();
  const input = {
    userProfile: profile(),
    workouts: [],
    currentDateTime: now
  };
  const first = createMotivationEngine(input, { random: () => 0, usedMessages });
  const second = createMotivationEngine(input, { random: () => 0, usedMessages });

  assert.notEqual(first.motivation_message, second.motivation_message);
});

test('ignores malformed and future workout dates without throwing', () => {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const result = run(profile(), [
    null,
    { date: 'not-a-date', status: 'completed' },
    { date: Symbol('invalid'), status: 'completed' },
    workoutOn(tomorrow)
  ]);

  assert.equal(result.weekly_workout_count, 0);
  assert.equal(result.last_workout_date, null);
  assert.equal(result.days_since_last_workout, null);
});

test('uses safe defaults for missing fitness goal and level', () => {
  const result = run({ weekly_workout_goal: 2 }, []);

  assert.match(result.motivation_message, /fitness/);
  assert.match(result.motivation_message, /build confidence/);
  assert.match(result.motivation_reason, /default/);
});

test('message templates have complete wording and only known placeholders', () => {
  const allowedPlaceholders = new Set([
    'count',
    'days',
    'goal',
    'levelAction',
    'streak'
  ]);

  for (const messages of Object.values(motivationalMessages)) {
    for (const message of messages) {
      assert.match(message, /^[A-Z]/);
      assert.match(message, /[.!?]$/);
      assert.doesNotMatch(message, /\b(?:undefined|null|NaN)\b/i);
      assert.doesNotMatch(message, /\bience\s*,/i);
      const placeholders = [...message.matchAll(/\{([^{}]*)\}/g)];
      const stripped = message.replace(/\{[^{}]*\}/g, '');
      assert.doesNotMatch(stripped, /[{}]/);
      for (const placeholder of placeholders) {
        assert.ok(allowedPlaceholders.has(placeholder[1]), placeholder[1]);
      }
    }
  }
});

test('messages adapt for beginner, intermediate, and advanced users', () => {
  const outputs = ['beginner', 'intermediate', 'advanced'].map((fitness_level) =>
    run(profile({ fitness_level }), [])
  );
  const messages = outputs.map((result) => result.motivation_message);

  assert.equal(new Set(messages).size, 3);
  assert.match(messages[0], /build confidence/);
  assert.match(messages[1], /routine you have started/);
  assert.match(messages[2], /training experience to good use/);
});

test('all returning-after-break templates are complete and grammatical', () => {
  const tenDaysAgo = new Date(now);
  tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
  const usedMessages = new Set();
  const input = {
    userProfile: profile({ fitness_level: 'advanced' }),
    workouts: [workoutOn(tenDaysAgo)],
    currentDateTime: now
  };
  const messages = Array.from({ length: 4 }, () =>
    createMotivationEngine(input, { random: () => 0, usedMessages })
      .motivation_message
  );

  assert.equal(new Set(messages).size, 4);
  for (const message of messages) {
    assert.match(message, /days away|days since your last workout|break does not erase|begin again|time away/i);
    assert.match(message, /put your training experience to good use/);
    assert.match(message, /[.!?]$/);
    assert.doesNotMatch(message, /\b(?:undefined|null|NaN)\b|\{[^}]*\}/i);
    assert.doesNotMatch(message, /\bience\s*,/i);
  }
});
