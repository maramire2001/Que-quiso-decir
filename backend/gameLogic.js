function generateQuestionPayload(question, allQuestions) {
  // Generate 3 distractors from the same category for more challenging options
  const sameCategoryQuestions = allQuestions.filter(q => q['Categoría'] === question['Categoría'] && q['Traducción simple'] !== question['Traducción simple']);
  
  const distractors = [];
  while (distractors.length < 3 && sameCategoryQuestions.length > 0) {
    const randomIndex = Math.floor(Math.random() * sameCategoryQuestions.length);
    const distractorText = sameCategoryQuestions[randomIndex]['Traducción simple'];
    if (!distractors.includes(distractorText)) {
      distractors.push(distractorText);
      sameCategoryQuestions.splice(randomIndex, 1); // Remove to avoid duplicates
    }
  }
  
  // If not enough from same category, fill with random
  while (distractors.length < 3) {
    const randomRow = allQuestions[Math.floor(Math.random() * allQuestions.length)];
    const distractorText = randomRow['Traducción simple'];
    if (distractorText !== question['Traducción simple'] && !distractors.includes(distractorText)) {
      distractors.push(distractorText);
    }
  }

  const allOptions = [question['Traducción simple'], ...distractors];
  // Shuffle options
  allOptions.sort(() => Math.random() - 0.5);

  return {
    id: question['ID'] || question['﻿ID'],
    phrase: question['Frase del Investigador'],
    options: allOptions,
  };
}

function calculateScore(timeMs, isCorrect, currentStreak, multiplier = 1) {
  if (!isCorrect) return { points: 0, streak: 0 };
  
  const basePoints = 100;
  // Speed bonus: max 50 points if answered in 0 ms, 0 points if answered in >= 30000 ms
  const speedBonus = Math.max(0, Math.floor(50 * (1 - timeMs / 30000)));
  const totalRaw = basePoints + speedBonus;
  
  const newStreak = currentStreak + 1;
  let streakMultiplier = 1;
  if (newStreak >= 10) streakMultiplier = 3.0;
  else if (newStreak >= 7) streakMultiplier = 2.5;
  else if (newStreak >= 5) streakMultiplier = 2.0;
  else if (newStreak >= 3) streakMultiplier = 1.5;
  
  return {
    points: Math.floor(totalRaw * streakMultiplier * multiplier),
    streak: newStreak,
    streakLevel: getStreakLevel(newStreak)
  };
}

function getStreakLevel(streak) {
  if (streak >= 10) return 'god';
  if (streak >= 7) return 'unstoppable';
  if (streak >= 5) return 'onfire';
  if (streak >= 3) return 'hot';
  return 'normal';
}

module.exports = {
  generateQuestionPayload,
  calculateScore,
};
