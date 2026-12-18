const { analyzeActivity, parseDate } = require('./activityAnalyzer');
const { generateMessage } = require('./messageGenerator');

const FITNESS_GOALS = new Set([
  'weight_loss',
  'muscle_gain',
  'endurance',
  'general_fitness'
]);
const FITNESS_LEVELS = new Set(['beginner', 'intermediate', 'advanced']);

function createMotivationEngine(input, options) {
  const data = input && typeof input === 'object' ? input : {};
  const suppliedProfile = data.userProfile || data.profile;
  const profile = suppliedProfile && typeof suppliedProfile === 'object'
    ? suppliedProfile
    : {};
  const fitnessGoalIsValid = FITNESS_GOALS.has(profile.fitness_goal);
  const fitnessLevelIsValid = FITNESS_LEVELS.has(profile.fitness_level);
  const weeklyWorkoutGoalIsValid = Number.isInteger(profile.weekly_workout_goal) &&
    profile.weekly_workout_goal > 0;
  const weeklyWorkoutGoal = weeklyWorkoutGoalIsValid
    ? profile.weekly_workout_goal
    : 0;

  const nowWasProvided = data.currentDateTime !== undefined;
  const parsedNow = parseDate(nowWasProvided ? data.currentDateTime : new Date());
  const now = parsedNow || new Date();
  const workoutsAreValid = Array.isArray(data.workouts);
  const workouts = workoutsAreValid ? data.workouts : [];
  const activity = analyzeActivity(workouts, now, weeklyWorkoutGoal);
  const profileIssue = !weeklyWorkoutGoalIsValid
    ? 'weekly_goal'
    : (!fitnessGoalIsValid || !fitnessLevelIsValid ? 'profile_details' : null);

  const analysis = {
    ...activity,
    weeklyWorkoutGoal,
    profileIssue,
    workoutHistoryEmpty: activity.lastWorkoutDate === null
  };
  const message = generateMessage(analysis, {
    fitness_goal: fitnessGoalIsValid ? profile.fitness_goal : 'general_fitness',
    fitness_level: fitnessLevelIsValid ? profile.fitness_level : 'beginner'
  }, options);

  if (profileIssue === 'profile_details') {
    message.motivation_reason += ' A missing or invalid fitness goal or level was replaced with a general default.';
  }
  if (!workoutsAreValid) {
    message.motivation_reason += ' Workout activity was not an array, so it was treated as empty.';
  }
  if (nowWasProvided && !parsedNow) {
    message.motivation_reason += ' The supplied current date/time was invalid, so the system date/time was used.';
  }

  return {
    motivation_message: message.motivation_message,
    weekly_workout_count: activity.weeklyWorkoutCount,
    weekly_workout_goal: weeklyWorkoutGoal,
    last_workout_date: activity.lastWorkoutDate,
    days_since_last_workout: activity.daysSinceLastWorkout,
    consecutive_consistent_weeks: activity.consecutiveConsistentWeeks,
    motivation_reason: message.motivation_reason
  };
}

module.exports = { createMotivationEngine };
