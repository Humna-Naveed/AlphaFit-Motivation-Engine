const test = require('node:test');
const assert = require('node:assert/strict');
const { createMotivationEngine } = require('../src/motivationEngine');
const {
  FITNESS_GOALS,
  LAST_WORKOUT_OPTIONS,
  createSampleInput,
  getWorkoutScenarioError,
  isWorkoutScenarioFeasible,
  parseChoice,
  parseIntegerInput
} = require('../src/interactiveTester');

test('validates integer ranges and supported choices', () => {
  assert.equal(parseIntegerInput('3', 1, 7), 3);
  assert.equal(parseIntegerInput('0', 1, 7), null);
  assert.equal(parseIntegerInput('-1', 0, 7), null);
  assert.equal(parseIntegerInput('2.5', 0, 7), null);
  assert.equal(parseIntegerInput('8', 0, 7), null);
  assert.equal(parseChoice('2', FITNESS_GOALS).value, 'muscle_gain');
  assert.equal(parseChoice('invalid', FITNESS_GOALS), null);
});

test('rejects inconsistent weekly counts and last-workout answers', () => {
  const now = new Date(2026, 5, 17, 15, 0, 0);
  const noHistory = LAST_WORKOUT_OPTIONS[6];
  const today = LAST_WORKOUT_OPTIONS[0];
  assert.match(getWorkoutScenarioError(1, noHistory, now), /Last workout date needs to be within this week/);
  assert.match(getWorkoutScenarioError(0, today, now), /Last workout date needs to be before this week/);
  assert.match(getWorkoutScenarioError(1, LAST_WORKOUT_OPTIONS[5], now), /Last workout date needs to be within this week/);
  assert.equal(isWorkoutScenarioFeasible(1, today, now), true);
  assert.equal(isWorkoutScenarioFeasible(0, LAST_WORKOUT_OPTIONS[5], now), true);
});

test('allows completed workouts to exceed the weekly target', () => {
  const now = new Date(2026, 5, 17, 15, 0, 0);
  const input = createSampleInput({
    fitnessGoal: 'general_fitness',
    fitnessLevel: 'advanced',
    weeklyWorkoutGoal: 6,
    completedCount: 7,
    lastWorkout: LAST_WORKOUT_OPTIONS[0]
  }, now);
  const result = createMotivationEngine(input, { random: () => 0 });

  assert.equal(getWorkoutScenarioError(7, LAST_WORKOUT_OPTIONS[0], now), null);
  assert.equal(input.workouts.length, 7);
  assert.equal(result.weekly_workout_count, 7);
  assert.equal(result.weekly_workout_goal, 6);
});

test('allows zero workouts with a previous-week workout record', () => {
  const now = new Date(2026, 5, 17, 15, 0, 0);
  const lastWorkout = LAST_WORKOUT_OPTIONS[5];
  const input = createSampleInput({
    fitnessGoal: 'endurance',
    fitnessLevel: 'beginner',
    weeklyWorkoutGoal: 3,
    completedCount: 0,
    lastWorkout
  }, now);
  const result = createMotivationEngine(input, { random: () => 0 });

  assert.equal(getWorkoutScenarioError(0, lastWorkout, now), null);
  assert.equal(input.workouts.length, 1);
  assert.equal(result.weekly_workout_count, 0);
  assert.equal(result.days_since_last_workout, 10);
});

test('builds coherent records and passes them through the existing engine', () => {
  const now = new Date(2026, 5, 17, 15, 0, 0);
  const answers = {
    fitnessGoal: 'endurance',
    fitnessLevel: 'intermediate',
    weeklyWorkoutGoal: 2,
    completedCount: 2,
    lastWorkout: LAST_WORKOUT_OPTIONS[0]
  };
  const input = createSampleInput(answers, now);
  const result = createMotivationEngine(input, { random: () => 0 });

  assert.equal(input.userProfile.fitness_goal, 'endurance');
  assert.equal(input.workouts.length, 2);
  assert.equal(result.weekly_workout_count, 2);
  assert.equal(result.weekly_workout_goal, 2);
  assert.equal(result.days_since_last_workout, 0);
  assert.equal(result.last_workout_date, now.toISOString());
  assert.match(result.motivation_message, /weekly goal of 2 workouts/);
  assert.ok(result.motivation_reason.length > 0);
});

test('represents no workout history with no records and null engine dates', () => {
  const input = createSampleInput({
    fitnessGoal: 'general_fitness',
    fitnessLevel: 'beginner',
    weeklyWorkoutGoal: 3,
    completedCount: 0,
    lastWorkout: LAST_WORKOUT_OPTIONS[6]
  }, new Date(2026, 5, 17, 15, 0, 0));
  const result = createMotivationEngine(input, { random: () => 0 });

  assert.deepEqual(input.workouts, []);
  assert.equal(result.last_workout_date, null);
  assert.equal(result.days_since_last_workout, null);
  assert.match(result.motivation_reason, /No completed workouts/);
});
