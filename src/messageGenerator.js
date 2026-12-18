const { motivationalMessages } = require('../data/motivationalMessages');

const GOAL_CATEGORIES = {
  weight_loss: 'weight_loss_motivation',
  muscle_gain: 'muscle_gain_motivation',
  endurance: 'endurance_motivation',
  general_fitness: 'general_fitness_motivation'
};

const LEVEL_ACTIONS = {
  beginner: 'build confidence one comfortable step at a time',
  intermediate: 'keep building the routine you have started',
  advanced: 'put your training experience to good use'
};

function pickFromMessages(messages, random, usedMessages) {
  const unusedMessages = messages.filter((message) => !usedMessages.has(message));
  const choices = unusedMessages.length > 0 ? unusedMessages : messages;
  const value = Number(random());
  const index = Number.isFinite(value)
    ? Math.min(choices.length - 1, Math.max(0, Math.floor(value * choices.length)))
    : 0;
  const message = choices[index];
  usedMessages.add(message);
  return message;
}

function chooseMessage(category, random, usedMessages) {
  return pickFromMessages(motivationalMessages[category], random, usedMessages);
}

function getActivityCategory(analysis) {
  if (analysis.daysSinceLastWorkout >= 7) {
    return 'returning_after_workout_break';
  }

  if (analysis.weeklyWorkoutCount >= analysis.weeklyWorkoutGoal) {
    return analysis.consecutiveConsistentWeeks > 1
      ? 'consistency_motivation'
      : 'weekly_workout_goal_achieved';
  }

  if (analysis.daysSinceLastWorkout === 0) {
    return 'workout_completed_encouragement';
  }

  return 'consistency_motivation';
}

function getActivityMessage(category, analysis, random, usedMessages) {
  let message;

  if (category === 'consistency_motivation') {
    if (analysis.consecutiveConsistentWeeks > 1) {
      message = chooseFromGroup(category, [0, 1], random, usedMessages);
    } else if (analysis.weeklyWorkoutCount > 0) {
      message = chooseFromGroup(category, [2], random, usedMessages);
    } else if (!analysis.workoutHistoryEmpty) {
      message = chooseFromGroup(category, [3], random, usedMessages);
    } else {
      message = chooseFromGroup(category, [4], random, usedMessages);
    }
  } else {
    message = chooseMessage(category, random, usedMessages);
  }

  return message
    .replaceAll('{count}', String(analysis.weeklyWorkoutCount))
    .replaceAll('{goal}', String(analysis.weeklyWorkoutGoal))
    .replaceAll('{streak}', String(analysis.consecutiveConsistentWeeks))
    .replaceAll('{days}', String(analysis.daysSinceLastWorkout))
    .replaceAll('{levelAction}', analysis.levelAction);
}

function chooseFromGroup(category, indexes, random, usedMessages) {
  const messages = motivationalMessages[category];
  return pickFromMessages(indexes.map((index) => messages[index]), random, usedMessages);
}

function generateMessage(analysis, profile, options) {
  const random = options && typeof options.random === 'function'
    ? options.random
    : Math.random;
  const usedMessages = options && options.usedMessages instanceof Set
    ? options.usedMessages
    : new Set();
  const goalCategory = GOAL_CATEGORIES[profile.fitness_goal] ||
    GOAL_CATEGORIES.general_fitness;
  const levelAction = LEVEL_ACTIONS[profile.fitness_level] ||
    LEVEL_ACTIONS.beginner;

  if (analysis.profileIssue === 'weekly_goal') {
    return {
      motivation_message: 'Choose a weekly workout goal greater than zero to receive useful activity-based motivation.',
      motivation_reason: 'The weekly workout goal is missing or invalid, so weekly progress and consistency cannot be measured.'
    };
  }

  const activityCategory = getActivityCategory(analysis);
  const analysisWithLevel = { ...analysis, levelAction };
  const activityMessage = getActivityMessage(
    activityCategory,
    analysisWithLevel,
    random,
    usedMessages
  );

  const goalMessage = chooseMessage(goalCategory, random, usedMessages);
  const reasonByCategory = {
    returning_after_workout_break:
      'The last completed workout was at least seven calendar days ago; the message pairs a welcoming return with the user’s fitness goal.',
    weekly_workout_goal_achieved:
      'The current calendar-week workout count meets the weekly goal; the message celebrates the achievement and reflects the user’s goal.',
    consistency_motivation: analysis.consecutiveConsistentWeeks > 1
      ? 'Multiple consecutive calendar weeks have met the weekly goal; the message recognizes consistency and reflects the user’s goal.'
      : analysis.workoutHistoryEmpty
        ? 'No completed workouts were found; the message encourages a manageable first session and reflects the user’s goal.'
        : analysis.weeklyWorkoutCount > 0
          ? 'The user has started this week’s routine but has not yet reached the weekly goal.'
          : 'The user has a recent workout history but no completed workouts in the current calendar week yet.',
    workout_completed_encouragement:
      'A completed workout was recorded today; the message recognizes the session and reflects the user’s goal.'
  };

  return {
    motivation_message: `${goalMessage} ${activityMessage}`,
    motivation_reason: reasonByCategory[activityCategory]
  };
}

module.exports = {
  GOAL_CATEGORIES,
  LEVEL_ACTIONS,
  generateMessage,
  getActivityCategory
};
