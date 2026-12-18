const { stdin, stdout } = require('node:process');
const readline = require('node:readline');
const { createMotivationEngine } = require('./src/motivationEngine');
const {
  FITNESS_GOALS,
  FITNESS_LEVELS,
  LAST_WORKOUT_OPTIONS,
  createSampleInput,
  formatReport,
  getWorkoutScenarioError,
  parseChoice,
  parseIntegerInput
} = require('./src/interactiveTester');

async function askUntilValid(askLine, output, prompt, parse, errorMessage) {
  while (true) {
    const answer = await askLine(prompt);
    const parsed = parse(answer);
    if (parsed !== null) {
      return parsed;
    }
    output.write(`${errorMessage}\n`);
  }
}

async function askChoice(askLine, output, title, choices) {
  output.write(`\n${title}\n`);
  choices.forEach((choice, index) => {
    output.write(`  ${index + 1}. ${choice.label}\n`);
  });
  return askUntilValid(
    askLine,
    output,
    'Choose an option (number or value): ',
    (answer) => parseChoice(answer, choices),
    'Please choose one of the listed options.'
  );
}

async function askForUser(askLine, output, usedMessages) {
  output.write('\n=== New tester profile ===\n');
  const name = await askUntilValid(
    askLine,
    output,
    'Enter user\'s name: ',
    (answer) => answer.trim() ? answer.trim() : null,
    'Name cannot be blank.'
  );
  const fitnessGoal = await askChoice(askLine, output, 'Select fitness goal:', FITNESS_GOALS);
  const fitnessLevel = await askChoice(askLine, output, 'Select fitness level:', FITNESS_LEVELS);
  const weeklyWorkoutGoal = await askUntilValid(
    askLine,
    output,
    'Enter weekly workout goal (1-7): ',
    (answer) => parseIntegerInput(answer, 1, 7),
    'Enter a whole-number target from 1 to 7.'
  );
  const completedCount = await askUntilValid(
    askLine,
    output,
    'Enter completed workouts this week (0-7): ',
    (answer) => parseIntegerInput(answer, 0, 7),
    'Enter a whole number from 0 to 7.'
  );
  const now = new Date();
  let lastWorkout;
  let lastWorkoutPrompt = 'When was the last workout?';
  while (true) {
    lastWorkout = await askChoice(
      askLine,
      output,
      lastWorkoutPrompt,
      LAST_WORKOUT_OPTIONS
    );
    const error = getWorkoutScenarioError(
      completedCount,
      lastWorkout,
      now
    );
    if (!error) {
      break;
    }
    output.write(`${error}\n`);
    lastWorkoutPrompt = 'Select a last-workout date that matches the count:';
  }

  const answers = {
    fitnessGoal: fitnessGoal.value,
    fitnessLevel: fitnessLevel.value,
    weeklyWorkoutGoal,
    completedCount,
    lastWorkout
  };
  const engineInput = createSampleInput(answers, now);
  const result = createMotivationEngine(engineInput, { usedMessages });
  output.write(formatReport(name, answers, result));
}

async function runInteractiveTester({ input = stdin, output = stdout } = {}) {
  const rl = readline.createInterface({ input, output });
  const answerLines = rl[Symbol.asyncIterator]();
  const askLine = async (prompt) => {
    output.write(prompt);
    const answer = await answerLines.next();
    if (answer.done) {
      throw new Error('Input ended before the tester was complete.');
    }
    return answer.value;
  };
  const usedMessages = new Set();
  try {
    output.write('AlphaFit Smart Motivation Engine - Interactive Tester\n');
    let anotherUser = true;
    while (anotherUser) {
      await askForUser(askLine, output, usedMessages);
      anotherUser = await askUntilValid(
        askLine,
        output,
        'Test another user? (y/n): ',
        (answer) => {
          const normalized = answer.trim().toLowerCase();
          return normalized === 'y' || normalized === 'yes'
            ? true
            : normalized === 'n' || normalized === 'no'
              ? false
              : null;
        },
        'Please enter y or n.'
      );
    }
    output.write('Thanks for testing AlphaFit!\n');
  } finally {
    rl.close();
  }
}

if (require.main === module) {
  runInteractiveTester().catch((error) => {
    console.error('Interactive tester failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { runInteractiveTester };
