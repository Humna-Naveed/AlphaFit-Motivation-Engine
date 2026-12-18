const test = require('node:test');
const assert = require('node:assert/strict');
const { createMotivationEngine } = require('../src/motivationEngine');
const { getWeekStart } = require('../src/activityAnalyzer');

function dateInWeek(weekStart, daysAfter, hour) {
  const date = new Date(weekStart);
  date.setDate(date.getDate() + daysAfter);
  date.setHours(hour || 12, 0, 0, 0);
  return date;
}

test('counts completed current-week workouts and ignores future or incomplete records', () => {
  const now = new Date(2026, 5, 17, 15, 0, 0);
  const currentWeek = getWeekStart(now);
  const result = createMotivationEngine({
    userProfile: {
      fitness_goal: 'endurance',
      fitness_level: 'beginner',
      weekly_workout_goal: 2
    },
    currentDateTime: now,
    workouts: [
      { date: dateInWeek(currentWeek, 0), status: 'completed' },
      { date: dateInWeek(currentWeek, 1), status: 'completed' },
      { date: dateInWeek(currentWeek, 2, 20), status: 'scheduled' },
      { date: dateInWeek(currentWeek, 4), status: 'completed' }
    ]
  });

  assert.equal(result.weekly_workout_count, 2);
  assert.equal(result.days_since_last_workout, 1);
  assert.equal(result.consecutive_consistent_weeks, 1);
});

test('does not count an unmet current week in the consecutive-week streak', () => {
  const now = new Date(2026, 5, 17, 15, 0, 0);
  const currentWeek = getWeekStart(now);
  const lastWeek = new Date(currentWeek);
  lastWeek.setDate(lastWeek.getDate() - 7);
  const twoWeeksAgo = new Date(lastWeek);
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 7);

  const result = createMotivationEngine({
    userProfile: {
      fitness_goal: 'weight_loss',
      fitness_level: 'intermediate',
      weekly_workout_goal: 2
    },
    currentDateTime: now,
    workouts: [
      { date: dateInWeek(currentWeek, 0), status: 'completed' },
      { date: dateInWeek(lastWeek, 0), status: 'completed' },
      { date: dateInWeek(lastWeek, 2), status: 'completed' },
      { date: dateInWeek(twoWeeksAgo, 1), status: 'completed' },
      { date: dateInWeek(twoWeeksAgo, 3), status: 'completed' }
    ]
  });

  assert.equal(result.weekly_workout_count, 1);
  assert.equal(result.consecutive_consistent_weeks, 2);
});

test('returns a personalized first-workout message when there is no history', () => {
  const result = createMotivationEngine({
    userProfile: {
      fitness_goal: 'general_fitness',
      fitness_level: 'beginner',
      weekly_workout_goal: 2
    },
    workouts: [],
    currentDateTime: new Date(2026, 5, 17, 15, 0, 0)
  }, { random: () => 0 });

  assert.equal(result.weekly_workout_count, 0);
  assert.equal(result.last_workout_date, null);
  assert.equal(result.days_since_last_workout, null);
  assert.match(result.motivation_message, /manageable first workout/);
});

test('returns a safe structured result for invalid inputs', () => {
  const result = createMotivationEngine({
    userProfile: { fitness_goal: 'not-a-goal', weekly_workout_goal: 0 },
    workouts: 'not-an-array',
    currentDateTime: 'not-a-date'
  }, { random: () => 0 });

  assert.equal(result.weekly_workout_count, 0);
  assert.equal(result.weekly_workout_goal, 0);
  assert.equal(result.last_workout_date, null);
  assert.equal(result.days_since_last_workout, null);
  assert.equal(result.consecutive_consistent_weeks, 0);
  assert.match(result.motivation_reason, /invalid/);
});

test('selects from multiple message templates', () => {
  const input = {
    userProfile: {
      fitness_goal: 'endurance',
      fitness_level: 'beginner',
      weekly_workout_goal: 2
    },
    workouts: [],
    currentDateTime: new Date(2026, 5, 17, 15, 0, 0)
  };
  const first = createMotivationEngine(input, { random: () => 0 });
  const second = createMotivationEngine(input, { random: () => 0.99 });

  assert.notEqual(first.motivation_message, second.motivation_message);
});
