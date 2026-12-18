function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

function workoutsThisWeek(count) {
  const now = new Date();
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const daysSinceMonday = (now.getDay() + 6) % 7;

  return Array.from({ length: Math.min(count, daysSinceMonday + 1) }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + daysSinceMonday - index);
    date.setHours(0, 0, 0, 0);
    return {
      date: date.toISOString(),
      status: 'completed',
      calories_burned: 250 + (index * 35)
    };
  });
}

const sampleUsers = [
  {
    name: 'Jordan',
    userProfile: {
      fitness_goal: 'weight_loss',
      fitness_level: 'beginner',
      weekly_workout_goal: 3
    },
    workouts: workoutsThisWeek(1)
  },
  {
    name: 'Morgan',
    userProfile: {
      fitness_goal: 'muscle_gain',
      fitness_level: 'intermediate',
      weekly_workout_goal: 3
    },
    workouts: [
      ...workoutsThisWeek(3),
      { date: daysAgo(8), status: 'completed', calories_burned: 310 },
      { date: daysAgo(10), status: 'completed', calories_burned: 280 },
      { date: daysAgo(12), status: 'completed', calories_burned: 340 }
    ]
  },
  {
    name: 'Taylor',
    userProfile: {
      fitness_goal: 'endurance',
      fitness_level: 'advanced',
      weekly_workout_goal: 4
    },
    workouts: [
      { date: daysAgo(10), status: 'completed', calories_burned: 420 },
      { date: daysAgo(12), status: 'completed', calories_burned: 390 }
    ]
  },
  {
    name: 'Alex',
    userProfile: {
      fitness_goal: 'general_fitness',
      fitness_level: 'beginner',
      weekly_workout_goal: 2
    },
    workouts: []
  }
];

module.exports = { sampleUsers };
