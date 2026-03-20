function generateQuestionPayload(question, allQuestions) {
  // Generate 3 distractors
  const distractors = [];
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

function calculateScore(timeMs, isCorrect, currentStreak) {
  if (!isCorrect) return { points: 0, streak: 0 };
  
  const basePoints = 100;
  // Speed bonus: max 50 points if answered in 0 ms, 0 points if answered in >= 20000 ms
  const speedBonus = Math.max(0, Math.floor(50 * (1 - timeMs / 20000)));
  const totalRaw = basePoints + speedBonus;
  
  const newStreak = currentStreak + 1;
  const multiplier = newStreak >= 3 ? 1.5 : 1;
  
  return {
    points: Math.floor(totalRaw * multiplier),
    streak: newStreak
  };
}

module.exports = {
  generateQuestionPayload,
  calculateScore,
};
