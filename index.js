const { createMotivationEngine } = require('./src/motivationEngine');
const { sampleUsers } = require('./data/sampleUsers');

const usedMessages = new Set();
const currentDateTime = new Date();

for (const sampleUser of sampleUsers) {
  const result = createMotivationEngine({
    userProfile: sampleUser.userProfile,
    workouts: sampleUser.workouts,
    currentDateTime
  }, { usedMessages });

  console.log(`\n${sampleUser.name}`);
  console.log(JSON.stringify(result, null, 2));
}
