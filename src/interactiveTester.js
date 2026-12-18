const FITNESS_GOALS = [
  { value: 'weight_loss', label: 'weight_loss' },
  { value: 'muscle_gain', label: 'muscle_gain' },
  { value: 'endurance', label: 'endurance' },
  { value: 'general_fitness', label: 'general_fitness' }
];

const FITNESS_LEVELS = [
  { value: 'beginner', label: 'beginner' },
  { value: 'intermediate', label: 'intermediate' },
  { value: 'advanced', label: 'advanced' }
];

const LAST_WORKOUT_OPTIONS = [
  { label: 'Today', daysAgo: 0 },
  { label: '1 day ago', daysAgo: 1 },
  { label: '3 days ago', daysAgo: 3 },
  { label: '5 days ago', daysAgo: 5 },
  { label: '7 days ago', daysAgo: 7 },
  { label: '10 days ago', daysAgo: 10 },
  { label: 'No workout history', daysAgo: null }
];

function parseIntegerInput(value, minimum, maximum) {
  const normalized = String(value).trim();
  if (!/^\d+$/.test(normalized)) {
    return null;
  }

  const number = Number(normalized);
  return Number.isSafeInteger(number) && number >= minimum && number <= maximum
    ? number
    : null;
}

function parseChoice(value, choices) {
  const normalized = String(value).trim().toLowerCase();
  const index = Number(normalized);
  if (/^\d+$/.test(normalized) && index >= 1 && index <= choices.length) {
    return choices[index - 1];
  }

  return choices.find((choice) =>
    choice.value === normalized || choice.label.toLowerCase() === normalized
  ) || null;
}

function getWeekStart(date) {
  const weekStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - daysSinceMonday);
  return weekStart;
}

function isWorkoutScenarioFeasible(workoutCount, lastWorkout, now) {
  if (lastWorkout.daysAgo === null) {
    return workoutCount === 0;
  }

  const lastDate = new Date(now);
  lastDate.setDate(lastDate.getDate() - lastWorkout.daysAgo);
  const isThisWeek =
    getWeekStart(lastDate).getTime() === getWeekStart(now).getTime();
  return workoutCount > 0 ? isThisWeek : !isThisWeek;
}

function getWorkoutScenarioError(workoutCount, lastWorkout, now) {
  if (lastWorkout.daysAgo === null && workoutCount !== 0) {
    return 'Last workout date needs to be within this week because completed workouts this week is greater than 0. Choose a date within this week.';
  }

  const lastDate = lastWorkout.daysAgo === null
    ? null
    : new Date(now.getFullYear(), now.getMonth(), now.getDate() - lastWorkout.daysAgo);
  const isThisWeek = lastDate &&
    getWeekStart(lastDate).getTime() === getWeekStart(now).getTime();

  if (!isThisWeek && workoutCount > 0) {
    return 'Last workout date needs to be within this week because completed workouts this week is greater than 0. Choose a date within this week.';
  }
  if (isThisWeek && workoutCount === 0) {
    return 'Last workout date needs to be before this week when completed workouts this week is 0. Choose a date before this week or No workout history.';
  }

  return null;
}

function createSampleInput(answers, currentDateTime) {
  const now = new Date(currentDateTime);
  const workouts = [];

  if (answers.lastWorkout.daysAgo !== null) {
    const lastDate = new Date(now);
    lastDate.setDate(lastDate.getDate() - answers.lastWorkout.daysAgo);
    const lastDateIsThisWeek =
      getWeekStart(lastDate).getTime() === getWeekStart(now).getTime();
    if (lastDateIsThisWeek) {
      const availableDates = [];
      const day = getWeekStart(lastDate);
      while (day <= lastDate) {
        const workoutDate = new Date(day);
        workoutDate.setHours(
          lastDate.getHours(),
          lastDate.getMinutes(),
          lastDate.getSeconds(),
          lastDate.getMilliseconds()
        );
        availableDates.push(workoutDate);
        day.setDate(day.getDate() + 1);
      }

      for (let index = 0; index < answers.completedCount; index += 1) {
        const workoutDate = index === answers.completedCount - 1
          ? lastDate
          : availableDates[index % availableDates.length];
        workouts.push({
          date: workoutDate.toISOString(),
          status: 'completed',
          workout_type: 'training_session',
          duration_minutes: 45
        });
      }
    } else {
      workouts.push({
        date: lastDate.toISOString(),
        status: 'completed',
        workout_type: 'training_session',
        duration_minutes: 45
      });
    }
  }

  return {
    userProfile: {
      fitness_goal: answers.fitnessGoal,
      fitness_level: answers.fitnessLevel,
      weekly_workout_goal: answers.weeklyWorkoutGoal
    },
    workouts,
    currentDateTime: now
  };
}

function formatReport(name, answers, result) {
  const lastWorkoutDate = result.last_workout_date
    ? new Date(result.last_workout_date).toLocaleString()
    : 'No workout history';
  const daysSince = result.days_since_last_workout === null
    ? 'N/A (no workout history)'
    : String(result.days_since_last_workout);
  const rows = [
    ['User name', name],
    ['Fitness goal', answers.fitnessGoal],
    ['Fitness level', answers.fitnessLevel],
    ['Weekly workout count', String(result.weekly_workout_count)],
    ['Weekly workout goal', String(result.weekly_workout_goal)],
    ['Last workout date', lastWorkoutDate],
    ['Days since last workout', daysSince],
    ['Consecutive consistent weeks', String(result.consecutive_consistent_weeks)]
  ];
  const innerWidth = 72;
  const divider = `+${'-'.repeat(innerWidth + 2)}+`;
  const wrap = (text) => {
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      if (line && line.length + word.length + 1 > innerWidth) {
        lines.push(line);
        line = '';
      }
      line = line ? `${line} ${word}` : word;
    }
    if (line) {
      lines.push(line);
    }
    return lines;
  };
  const boxed = (text) => wrap(text)
    .map((line) => `| ${line.padEnd(innerWidth)} |`);
  const title = 'ALPHAFIT MOTIVATION REPORT';
  const centeredTitle = title
    .padStart(Math.floor((innerWidth + title.length) / 2))
    .padEnd(innerWidth);
  return [
    '',
    divider,
    `| ${centeredTitle} |`,
    divider,
    ...rows.flatMap(([label, value]) => boxed(`${label}: ${value}`)),
    divider,
    ...boxed(`Motivation message: ${result.motivation_message}`),
    ...boxed(`Motivation reason: ${result.motivation_reason}`),
    divider,
    ''
  ].join('\n');
}

module.exports = {
  FITNESS_GOALS,
  FITNESS_LEVELS,
  LAST_WORKOUT_OPTIONS,
  createSampleInput,
  formatReport,
  getWorkoutScenarioError,
  isWorkoutScenarioFeasible,
  parseChoice,
  parseIntegerInput
};
