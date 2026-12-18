const DAY_IN_MS = 24 * 60 * 60 * 1000;

function parseDate(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (!(value instanceof Date) && typeof value !== 'string' && typeof value !== 'number') {
    return null;
  }

  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getWeekStart(date) {
  const weekStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - daysSinceMonday);
  return weekStart;
}

function getCalendarDayNumber(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_IN_MS;
}

function isCompletedWorkout(workout) {
  if (!workout || typeof workout !== 'object') {
    return false;
  }

  if (workout.completed === false) {
    return false;
  }

  return workout.status === undefined ||
    String(workout.status).trim().toLowerCase() === 'completed';
}

function analyzeActivity(workouts, now, weeklyWorkoutGoal) {
  const currentWeekStart = getWeekStart(now);
  const currentWeekKey = currentWeekStart.getTime();
  const workoutsByWeek = new Map();
  const validWorkouts = [];

  for (const workout of workouts) {
    if (!isCompletedWorkout(workout)) {
      continue;
    }

    const workoutDateValue = workout.date !== undefined
      ? workout.date
      : workout.datetime !== undefined
        ? workout.datetime
        : workout.workoutDate;
    const workoutDate = parseDate(workoutDateValue);
    if (!workoutDate || workoutDate > now) {
      continue;
    }

    validWorkouts.push(workoutDate);
    const weekKey = getWeekStart(workoutDate).getTime();
    workoutsByWeek.set(weekKey, (workoutsByWeek.get(weekKey) || 0) + 1);
  }

  validWorkouts.sort((left, right) => right.getTime() - left.getTime());

  const weeklyWorkoutCount = workoutsByWeek.get(currentWeekKey) || 0;
  const currentWeekGoalMet = weeklyWorkoutGoal > 0 &&
    weeklyWorkoutCount >= weeklyWorkoutGoal;

  // An unmet current week is still in progress, so streak counting starts last week.
  let streakWeek = new Date(currentWeekStart);
  if (!currentWeekGoalMet) {
    streakWeek.setDate(streakWeek.getDate() - 7);
  }

  let consecutiveConsistentWeeks = 0;
  while ((workoutsByWeek.get(streakWeek.getTime()) || 0) >= weeklyWorkoutGoal &&
    weeklyWorkoutGoal > 0) {
    consecutiveConsistentWeeks += 1;
    streakWeek.setDate(streakWeek.getDate() - 7);
  }

  const lastWorkout = validWorkouts[0] || null;

  return {
    weeklyWorkoutCount,
    lastWorkoutDate: lastWorkout ? lastWorkout.toISOString() : null,
    daysSinceLastWorkout: lastWorkout
      ? getCalendarDayNumber(now) - getCalendarDayNumber(lastWorkout)
      : null,
    consecutiveConsistentWeeks
  };
}

module.exports = {
  analyzeActivity,
  getWeekStart,
  parseDate
};
