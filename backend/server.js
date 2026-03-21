const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');
const { generateQuestionPayload, calculateScore } = require('./gameLogic');

const app = express();
app.use(cors());

// Serve static files from the React frontend app
const frontendDistPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDistPath));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

let questions = [];
const CSV_PATH = path.join(__dirname, 'data.csv');

fs.createReadStream(CSV_PATH)
  .pipe(csv())
  .on('data', (data) => questions.push(data))
  .on('end', () => {
    console.log(`Loaded ${questions.length} questions from CSV.`);
    // Initialize available questions
    gameState.availableQuestionIndices = [...Array(questions.length).keys()];
  });

const GAME_PHASES = {
  WAITING: 'WAITING',
  QUESTION: 'QUESTION',
  REVEAL: 'REVEAL',
  ROUND_END: 'ROUND_END',
  END: 'END'
};

const gameState = {
  phase: GAME_PHASES.WAITING,
  currentQuestionIndex: -1,
  currentQuestion: null,
  questionPayload: null,
  startTime: 0,
  hostId: null,
  questionsInRound: 0,
  roundNumber: 1,
  maxQuestionsPerRound: 5,
  availableQuestionIndices: [], // Will be initialized after loading CSV
  multiplier: 1, // For power-ups
  // Bracket system
  bracketMode: null, // 'individual', 'teams', 'university'
  bracketSize: 0, // 4, 8, 16
  bracketParticipants: [], // [{id, name, type, members, score}]
  currentBracketRound: 0,
  bracketMatchups: [], // current round matchups [{p1, p2, winner}]
  bracketRounds: [], // all rounds [rounds of matchups]
  demoMode: false, // Demo mode for presentations
  demoPlayers: [], // Simulated players for demo
};

const players = {}; 
// players[socketId] = { id, name, uni, faculty, score, streak, hasAnsweredThisRound }

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Send initial state
  socket.emit('gameStateUpdate', {
    ...gameState, 
    currentQuestion: null // Hide the actual correct answer from players
  });
  socket.emit('leaderboardUpdate', calculateLeaderboard());

  socket.on('adminConnect', () => {
    gameState.hostId = socket.id;
    console.log('Admin connected:', socket.id);
  });

  socket.on('playerJoin', (data) => {
    const { name, uni, faculty, sessionId } = data;
    // Simple session resume logic could go here based on sessionId
    players[socket.id] = {
      id: socket.id,
      sessionId,
      name,
      uni,
      faculty,
      score: 0,
      streak: 0,
      hasAnsweredThisRound: false,
    };
    console.log('Player joined:', data);
    io.emit('leaderboardUpdate', calculateLeaderboard());
  });

  socket.on('adminStart', () => {
    if (socket.id !== gameState.hostId) return;
    gameState.currentQuestionIndex = -1;
    gameState.questionsInRound = 0;
    gameState.roundNumber = 1;
    gameState.availableQuestionIndices = [...Array(questions.length).keys()]; // Reset to all questions
    gameState.multiplier = 1;
    gameState.phase = GAME_PHASES.WAITING;
    io.emit('gameStateUpdate', getClientGameState());
  });

  socket.on('adminNext', () => {
    if (socket.id !== gameState.hostId) return;
    
    // If coming from ROUND_END, start new round or advance bracket
    if (gameState.phase === GAME_PHASES.ROUND_END) {
      if (gameState.bracketMode) {
        // Advance bracket
        gameState.bracketMatchups.forEach(matchup => {
          if (matchup.p1 && matchup.p2) {
            const score1 = calculateParticipantScore(matchup.p1);
            const score2 = calculateParticipantScore(matchup.p2);
            matchup.winner = score1 > score2 ? matchup.p1 : matchup.p2;
          } else if (matchup.p1) {
            matchup.winner = matchup.p1; // bye
          }
        });

        const winners = gameState.bracketMatchups.map(m => m.winner).filter(w => w);

        if (winners.length === 0) {
          gameState.phase = GAME_PHASES.END;
          io.emit('bracketMessage', { text: `Sin participantes para continuar.`, type: 'error' });
          io.emit('gameStateUpdate', getClientGameState());
          io.emit('bracketUpdate', {
            mode: gameState.bracketMode,
            size: gameState.bracketParticipants.length,
            participants: gameState.bracketParticipants,
            rounds: gameState.bracketRounds,
            currentRound: gameState.currentBracketRound
          });
          return;
        }

        if (winners.length === 1) {
          gameState.phase = GAME_PHASES.END;
          const winnerName = winners[0]?.name || 'Ganador';
          io.emit('bracketMessage', { text: `¡Felicidades ${winnerName}! Torneo completado 🏆`, type: 'final' });
          io.emit('gameStateUpdate', getClientGameState());
          io.emit('bracketUpdate', {
            mode: gameState.bracketMode,
            size: gameState.bracketParticipants.length,
            participants: gameState.bracketParticipants,
            rounds: gameState.bracketRounds,
            currentRound: gameState.currentBracketRound
          });
          return;
        }

        // Next round building
        gameState.currentBracketRound++;
        const nextMatchups = createRoundMatchups(winners);
        gameState.bracketRounds.push(nextMatchups);
        gameState.bracketMatchups = nextMatchups;

        const roundWinners = winners.map(w => w.name).join(', ');
        io.emit('bracketMessage', { text: `¡Avanzan: ${roundWinners}! 🎉`, type: 'round' });

        gameState.questionsInRound = 0;
        gameState.roundNumber++;
        gameState.phase = GAME_PHASES.WAITING;
        io.emit('bracketUpdate', {
          mode: gameState.bracketMode,
          size: gameState.bracketParticipants.length,
          participants: gameState.bracketParticipants,
          rounds: gameState.bracketRounds,
          currentRound: gameState.currentBracketRound
        });
        io.emit('gameStateUpdate', getClientGameState());
        return;
      }

      // If not bracket mode, proceed with existing round reset
      gameState.questionsInRound = 0;
      gameState.roundNumber++;
      gameState.phase = GAME_PHASES.WAITING;
      io.emit('gameStateUpdate', getClientGameState());
      return;
    }

    gameState.questionsInRound++;

    if (gameState.availableQuestionIndices.length === 0) {
      gameState.phase = GAME_PHASES.END;
      io.emit('gameStateUpdate', getClientGameState());
      return;
    }

    // Select random question
    const randomIndex = Math.floor(Math.random() * gameState.availableQuestionIndices.length);
    gameState.currentQuestionIndex = gameState.availableQuestionIndices.splice(randomIndex, 1)[0];
    gameState.currentQuestion = questions[gameState.currentQuestionIndex];
    gameState.questionPayload = generateQuestionPayload(gameState.currentQuestion, questions);
    gameState.phase = GAME_PHASES.QUESTION;
    gameState.startTime = Date.now();
    
    // Reset player answer status
    Object.values(players).forEach(p => p.hasAnsweredThisRound = false);

    io.emit('gameStateUpdate', getClientGameState());

    // Auto-reveal after 10 seconds
    setTimeout(() => {
      if (gameState.phase === GAME_PHASES.QUESTION && gameState.currentQuestion.phrase === questions[gameState.currentQuestionIndex].phrase) {
        gameState.phase = GAME_PHASES.REVEAL;
        gameState.multiplier = 1;
        io.emit('gameStateUpdate', getClientGameState());

        if (gameState.questionsInRound >= gameState.maxQuestionsPerRound) {
          setTimeout(() => {
            gameState.phase = GAME_PHASES.ROUND_END;
            io.emit('gameStateUpdate', getClientGameState());
          }, 5000);
        }
      }
    }, 10000);

    // Demo mode: auto-answer for demo players
    if (gameState.demoMode && gameState.demoPlayers.length > 0) {
      gameState.demoPlayers.forEach((demoPlayer, index) => {
        const delay = 2000 + (index * 500); // Stagger answers
        setTimeout(() => {
          if (gameState.phase === GAME_PHASES.QUESTION && !demoPlayer.hasAnsweredThisRound) {
            // Simulate answer (70% correct rate)
            const isCorrect = Math.random() < 0.7;
            const answer = isCorrect ? gameState.currentQuestion['Traducción simple'] : 'wrong_answer';
            const timeMs = 2000 + Math.random() * 8000; // 2-10 seconds

            demoPlayer.hasAnsweredThisRound = true;
            const { points, streak, streakLevel } = calculateScore(timeMs, isCorrect, demoPlayer.streak, gameState.multiplier);
            demoPlayer.score += points;
            demoPlayer.streak = streak;

            socket.emit('answerResult', { isCorrect, points, streak, streakLevel });
            io.emit('leaderboardUpdate', calculateLeaderboard());
          }
        }, delay);
      });
    }
  });
      participants: gameState.bracketParticipants,
      rounds: gameState.bracketRounds,
      currentRound: gameState.currentBracketRound
    });
    io.emit('gameStateUpdate', getClientGameState());
    return;
  }
    
    gameState.questionsInRound++;
    
    if (gameState.availableQuestionIndices.length === 0) {
      gameState.phase = GAME_PHASES.END;
      io.emit('gameStateUpdate', getClientGameState());
      return;
    }
    
    // Select random question
    const randomIndex = Math.floor(Math.random() * gameState.availableQuestionIndices.length);
    gameState.currentQuestionIndex = gameState.availableQuestionIndices.splice(randomIndex, 1)[0];
    gameState.currentQuestion = questions[gameState.currentQuestionIndex];
    gameState.questionPayload = generateQuestionPayload(gameState.currentQuestion, questions);
    gameState.phase = GAME_PHASES.QUESTION;
    gameState.startTime = Date.now();
    
    // Reset player answer status
    Object.values(players).forEach(p => p.hasAnsweredThisRound = false);

    io.emit('gameStateUpdate', getClientGameState());

    // Auto-reveal after 30 seconds
    setTimeout(() => {
      // check if it's still the same question phase
      if (gameState.phase === GAME_PHASES.QUESTION && gameState.currentQuestion.phrase === questions[gameState.currentQuestionIndex].phrase) {
        gameState.phase = GAME_PHASES.REVEAL;
        gameState.multiplier = 1; // Reset multiplier after reveal
        io.emit('gameStateUpdate', getClientGameState());
        
        // If this was the last question in the round, go to ROUND_END
        if (gameState.questionsInRound >= gameState.maxQuestionsPerRound) {
          setTimeout(() => {
            gameState.phase = GAME_PHASES.ROUND_END;
            io.emit('gameStateUpdate', getClientGameState());
          }, 5000); // Wait 5 seconds after reveal to show results
        }
      }
    }, 10000);
  });
  
  socket.on('adminReveal', () => {
    if (socket.id !== gameState.hostId) return;
    if (gameState.phase === GAME_PHASES.QUESTION) {
      gameState.phase = GAME_PHASES.REVEAL;
      io.emit('gameStateUpdate', getClientGameState());
    }
  });

  socket.on('adminReset', () => {
    if (socket.id !== gameState.hostId) return;
    for (const key in players) {
      delete players[key];
    }
    gameState.currentQuestionIndex = -1;
    gameState.questionsInRound = 0;
    gameState.roundNumber = 1;
    gameState.availableQuestionIndices = [...Array(questions.length).keys()]; // Reset
    gameState.multiplier = 1;
    gameState.phase = GAME_PHASES.WAITING;
    // Reset bracket
    gameState.bracketMode = null;
    gameState.bracketSize = 0;
    gameState.bracketParticipants = [];
    gameState.currentBracketRound = 0;
    gameState.bracketMatchups = [];
    gameState.bracketRounds = [];
    // Reset demo
    gameState.demoMode = false;
    gameState.demoPlayers = [];
    io.emit('leaderboardUpdate', calculateLeaderboard());
    io.emit('gameStateUpdate', getClientGameState());
    io.emit('bracketUpdate', null);
  });

  socket.on('getAllQuestions', () => {
    if (socket.id === gameState.hostId) {
      socket.emit('allQuestions', questions);
    }
  });

  socket.on('setBracketMode', (data) => {
    if (socket.id !== gameState.hostId) return;
    const { mode, size, teams } = data;
    gameState.bracketMode = mode;
    gameState.bracketSize = size > 0 ? size : null; // null = auto

    if (mode === 'teams' && teams && teams.length > 0) {
      gameState.bracketParticipants = teams.map((team, i) => ({
        id: `team_${i + 1}`,
        name: team.name,
        type: 'team',
        members: team.members,
        score: 0
      }));
    } else {
      gameState.bracketParticipants = createBracketParticipants(mode, size);
    }

    // Initial matchups, soporta cualquier count
    gameState.bracketRounds = [createRoundMatchups(gameState.bracketParticipants)];
    gameState.bracketMatchups = gameState.bracketRounds[0];
    gameState.currentBracketRound = 0;

    io.emit('bracketUpdate', {
      mode: gameState.bracketMode,
      size: gameState.bracketParticipants.length,
      participants: gameState.bracketParticipants,
      rounds: gameState.bracketRounds,
      currentRound: gameState.currentBracketRound
    });
  });

  socket.on('startBracket', () => {
    if (socket.id !== gameState.hostId || !gameState.bracketMode) return;
    gameState.currentQuestionIndex = -1;
    gameState.questionsInRound = 0;
    gameState.roundNumber = 1;
    gameState.availableQuestionIndices = [...Array(questions.length).keys()];
    gameState.multiplier = 1;
    gameState.phase = GAME_PHASES.WAITING;
    io.emit('gameStateUpdate', getClientGameState());
  });

  socket.on('toggleDemoMode', (enabled) => {
    if (socket.id !== gameState.hostId) return;
    gameState.demoMode = enabled;

    if (enabled) {
      // Create demo players
      gameState.demoPlayers = createDemoPlayers(8);
      // Add them to players object
      gameState.demoPlayers.forEach(p => {
        players[p.id] = p;
      });
      io.emit('demoPlayersAdded', gameState.demoPlayers);
    } else {
      // Remove demo players
      gameState.demoPlayers.forEach(p => {
        delete players[p.id];
      });
      gameState.demoPlayers = [];
    }

    io.emit('leaderboardUpdate', calculateLeaderboard());
    io.emit('gameStateUpdate', getClientGameState());
  });

  socket.on('submitAnswer', (answer) => {
    const player = players[socket.id];
    if (!player || player.hasAnsweredThisRound || gameState.phase !== GAME_PHASES.QUESTION) return;

    player.hasAnsweredThisRound = true;
    const timeMs = Date.now() - gameState.startTime;
    const isCorrect = answer === gameState.currentQuestion['Traducción simple'];
    
    const { points, streak, streakLevel } = calculateScore(timeMs, isCorrect, player.streak, gameState.multiplier);
    player.score += points;
    player.streak = streak;

    socket.emit('answerResult', { isCorrect, points, streak, streakLevel });
    io.emit('leaderboardUpdate', calculateLeaderboard());
    
    // Check for university overtake
    if (isCorrect) {
      checkUniversityOvertake(player);
    }
  });

  function checkUniversityOvertake(currentPlayer) {
    const currentUni = currentPlayer.uni;
    const currentScore = currentPlayer.score;
    
    for (const id in players) {
      const other = players[id];
      if (other.uni !== currentUni && other.score < currentScore) {
        // Overtake detected
        io.emit('universityOvertake', {
          overtaker: currentPlayer.name,
          overtaken: other.name,
          uni1: currentUni,
          uni2: other.uni
        });
        break; // Only one message per answer
      }
    }
  }

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    if (socket.id === gameState.hostId) {
      gameState.hostId = null;
    }
  });

  function getClientGameState() {
    return {
      phase: gameState.phase,
      questionPayload: gameState.questionPayload,
      startTime: gameState.startTime,
      correctAnswer: gameState.phase === GAME_PHASES.REVEAL ? gameState.currentQuestion['Traducción simple'] : null,
      theNakedTruth: gameState.phase === GAME_PHASES.REVEAL ? gameState.currentQuestion['La verdad desnuda'] : null,
      roundNumber: gameState.roundNumber,
      questionsInRound: gameState.questionsInRound,
      maxQuestionsPerRound: gameState.maxQuestionsPerRound,
      bracketMode: gameState.bracketMode,
      bracketSize: gameState.bracketSize,
      currentBracketRound: gameState.currentBracketRound,
      bracketMatchups: gameState.bracketMatchups,
    };
  }

  function calculateLeaderboard() {
    const playerList = Object.values(players);
    const top5 = [...playerList].sort((a, b) => b.score - a.score).slice(0, 5);
    
    const uniScores = {};
    playerList.forEach(p => {
      if (!uniScores[p.uni]) uniScores[p.uni] = 0;
      uniScores[p.uni] += p.score;
    });

    return { top5, uniScores };
  }

  function nearestPowerOfTwo(n) {
    if (n <= 2) return 2;
    return 2 ** Math.ceil(Math.log2(n));
  }

  function getBracketSizeForMode(mode, requestedSize) {
    const playerList = Object.values(players);
    if (requestedSize && requestedSize > 0) {
      return requestedSize;
    }

    if (mode === 'individual') {
      const total = playerList.length;
      return Math.max(2, nearestPowerOfTwo(total));
    }

    if (mode === 'university') {
      const uniGroups = {};
      playerList.forEach(p => {
        if (!uniGroups[p.uni]) uniGroups[p.uni] = [];
        uniGroups[p.uni].push(p);
      });
      const total = Object.keys(uniGroups).length;
      return Math.max(2, nearestPowerOfTwo(total));
    }

    if (mode === 'teams') {
      const total = Math.max(2, playerList.length);
      return Math.max(2, nearestPowerOfTwo(total));
    }

    return 2;
  }

  function createRoundMatchups(participants) {
    const shuffled = [...participants].sort(() => Math.random() - 0.5);
    const matchups = [];

    for (let i = 0; i < shuffled.length; i += 2) {
      const p1 = shuffled[i];
      const p2 = shuffled[i + 1] || null;
      const matchup = { p1, p2, winner: null, bye: !p2 };
      if (!p2) matchup.winner = p1; // bye forwards automatically
      matchups.push(matchup);
    }

    return matchups;
  }

  function createBracketParticipants(mode, size) {
    const playerList = Object.values(players);
    if (playerList.length === 0) return [];

    let participants = [];
    if (mode === 'individual') {
      participants = playerList.map(p => ({
        id: p.id,
        name: p.name,
        type: 'player',
        members: [p.id],
        score: 0
      }));
    } else if (mode === 'university') {
      const uniGroups = {};
      playerList.forEach(p => {
        if (!uniGroups[p.uni]) uniGroups[p.uni] = [];
        uniGroups[p.uni].push(p);
      });
      participants = Object.entries(uniGroups).map(([uni, members]) => ({
        id: uni,
        name: uni,
        type: 'university',
        members: members.map(p => p.id),
        score: 0
      }));
    } else if (mode === 'teams') {
      const teamCount = size > 0 ? size : Math.max(1, playerList.length);
      const shuffled = [...playerList].sort(() => Math.random() - 0.5);
      const teamSize = Math.ceil(playerList.length / teamCount);
      for (let i = 0; i < teamCount; i++) {
        const teamMembers = shuffled.slice(i * teamSize, (i + 1) * teamSize);
        if (teamMembers.length > 0) {
          participants.push({
            id: `team_${i + 1}`,
            name: `Equipo ${i + 1}`,
            type: 'team',
            members: teamMembers.map(p => p.id),
            score: 0
          });
        }
      }
    }

    return participants;
  }

  function createDemoPlayers(count = 8) {
    const demoNames = [
      'Ana García', 'Carlos López', 'María Rodríguez', 'Juan Martínez',
      'Laura Sánchez', 'Pedro González', 'Sofia Pérez', 'Diego Ramírez',
      'Carmen Torres', 'Miguel Fernández', 'Isabel Ruiz', 'Antonio Díaz',
      'Elena Moreno', 'José Álvarez', 'Cristina Jiménez', 'Francisco Muñoz'
    ];

    const universities = [
      'Universidad Nacional', 'Pontificia Universidad', 'Instituto Tecnológico',
      'Universidad Autónoma', 'Universidad Central', 'Instituto Superior'
    ];

    const faculties = [
      'Ingeniería', 'Medicina', 'Derecho', 'Economía', 'Arquitectura',
      'Ciencias Sociales', 'Humanidades', 'Ciencias Exactas'
    ];

    const players = [];
    for (let i = 0; i < count; i++) {
      const id = `demo_${i}`;
      players.push({
        id,
        name: demoNames[i % demoNames.length],
        uni: universities[i % universities.length],
        faculty: faculties[i % faculties.length],
        score: 0,
        streak: 0,
        hasAnsweredThisRound: false,
        isDemo: true
      });
    }
    return players;
  }
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
