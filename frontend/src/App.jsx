import { useState, useEffect } from 'react';
import { socket } from './socket';
import StartScreen from './components/StartScreen';
import AdminPanel from './components/AdminPanel';
import GameScreen from './components/GameScreen';
import Leaderboard from './components/Leaderboard';
import { Activity } from 'lucide-react';

const BADGES = {
  firstGame: { id: 'firstGame', name: 'Primer Juego', description: 'Juega tu primera partida', icon: '🎮' },
  streak5: { id: 'streak5', name: 'Racha de 5', description: 'Consigue 5 respuestas correctas seguidas', icon: '🔥' },
  lightning: { id: 'lightning', name: 'Velocidad Relámpago', description: 'Responde correctamente en menos de 3 segundos', icon: '⚡' },
  perfect: { id: 'perfect', name: 'Perfecto', description: 'Completa una ronda sin errores', icon: '💎' },
  veteran: { id: 'veteran', name: '10 Partidas', description: 'Juega 10 partidas', icon: '🏆' },
  linguist: { id: 'linguist', name: 'Lingüista', description: '50 respuestas correctas acumuladas', icon: '📚' },
  professor: { id: 'professor', name: 'Catedrático', description: 'Ronda perfecta 3 veces', icon: '🎓' },
  turboNeuron: { id: 'turboNeuron', name: 'Neurona Turbo', description: '10 respuestas correctas en menos de 5 segundos', icon: '🧠' },
  ambassador: { id: 'ambassador', name: 'Embajador', description: 'Primer lugar en leaderboard universitario', icon: '🏅' },
  sniper: { id: 'sniper', name: 'Francotirador', description: 'Respuesta correcta en los últimos 3 segundos', icon: '🎯' },
  survivor: { id: 'survivor', name: 'Sobreviviente', description: 'Respuesta correcta con 2 segundos o menos restantes', icon: '⏳' },
  amnesia: { id: 'amnesia', name: 'Sin Memoria', description: 'Jugar 5 partidas en el mismo día', icon: '🕰️' },
};

function App() {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [role, setRole] = useState(null); // 'admin' or 'player'
  const [gameState, setGameState] = useState({ phase: 'WAITING' });
  const [leaderboard, setLeaderboard] = useState({});
  const [playerInfo, setPlayerInfo] = useState(null);
  const [overtakeMessage, setOvertakeMessage] = useState(null);
  const [bracketData, setBracketData] = useState(null);
  const [bracketAnnouncement, setBracketAnnouncement] = useState(null);
  const [playerStats, setPlayerStats] = useState(() => {
    const saved = localStorage.getItem('playerStats');
    return saved ? JSON.parse(saved) : {
      badges: [],
      gamesPlayed: 0,
      maxStreak: 0,
      perfectRounds: 0,
      errorsInRound: 0,
      totalCorrect: 0,
      fastAnswers: 0,
      sniperAnswers: 0,
      survivorAnswers: 0,
      dailyGames: 0,
      lastGameDate: null,
    };
  });

  const saveStats = (newStats) => {
    setPlayerStats(newStats);
    localStorage.setItem('playerStats', JSON.stringify(newStats));
  };

  const checkBadges = (action, data = {}) => {
    const newBadges = [...playerStats.badges];
    let updatedStats = { ...playerStats };

    if (action === 'joinGame' && !playerStats.badges.includes('firstGame')) {
      newBadges.push('firstGame');
    }

    if (action === 'answer' && data.isCorrect && data.streak >= 5 && !playerStats.badges.includes('streak5')) {
      newBadges.push('streak5');
    }

    if (action === 'answer' && data.isCorrect && data.timeMs < 3000 && !playerStats.badges.includes('lightning')) {
      newBadges.push('lightning');
    }

    if (action === 'answer' && data.isCorrect) {
      updatedStats.totalCorrect += 1;
      if (data.timeMs < 5000) updatedStats.fastAnswers += 1;
      if (data.timeRemaining <= 3) updatedStats.sniperAnswers += 1;
      if (data.timeRemaining <= 2) updatedStats.survivorAnswers += 1;
    }

    if (action === 'roundEnd' && data.perfect && !playerStats.badges.includes('perfect')) {
      newBadges.push('perfect');
      updatedStats.perfectRounds += 1;
    }

    if (action === 'roundEnd' && playerStats.gamesPlayed + 1 >= 10 && !playerStats.badges.includes('veteran')) {
      newBadges.push('veteran');
    }

    // Nuevos badges
    if (updatedStats.totalCorrect >= 50 && !playerStats.badges.includes('linguist')) {
      newBadges.push('linguist');
    }

    if (updatedStats.perfectRounds >= 3 && !playerStats.badges.includes('professor')) {
      newBadges.push('professor');
    }

    if (updatedStats.fastAnswers >= 10 && !playerStats.badges.includes('turboNeuron')) {
      newBadges.push('turboNeuron');
    }

    if (updatedStats.sniperAnswers >= 1 && !playerStats.badges.includes('sniper')) {
      newBadges.push('sniper');
    }

    if (updatedStats.survivorAnswers >= 1 && !playerStats.badges.includes('survivor')) {
      newBadges.push('survivor');
    }

    if (action === 'leaderboard') {
      const maxScore = Math.max(...Object.values(data.uniScores));
      if (data.uniScores[data.playerUni] === maxScore && !playerStats.badges.includes('ambassador')) {
        newBadges.push('ambassador');
      }
    }

    // Para amnesia, check daily
    const today = new Date().toDateString();
    if (action === 'roundEnd') {
      if (playerStats.lastGameDate === today) {
        updatedStats.dailyGames += 1;
      } else {
        updatedStats.dailyGames = 1;
        updatedStats.lastGameDate = today;
      }
      if (updatedStats.dailyGames >= 5 && !playerStats.badges.includes('amnesia')) {
        newBadges.push('amnesia');
      }
    }

    if (newBadges.length > playerStats.badges.length) {
      updatedStats.badges = newBadges;
      saveStats(updatedStats);
    }
  };

  useEffect(() => {
    function onConnect() {
      setIsConnected(true);
    }
    function onDisconnect() {
      setIsConnected(false);
    }
    function onGameStateUpdate(state) {
      if (state.phase === 'ROUND_END' && gameState.phase !== 'ROUND_END') {
        // Round ended
        const perfect = playerStats.errorsInRound === 0;
        checkBadges('roundEnd', { perfect });
        saveStats({ ...playerStats, gamesPlayed: playerStats.gamesPlayed + 1, errorsInRound: 0 });
      }
      setGameState(state);
    }
    function onLeaderboardUpdate(data) {
      setLeaderboard(data);
      if (playerInfo) {
        checkBadges('leaderboard', { uniScores: data.uniScores, playerUni: playerInfo.uni });
      }
    }
    function onAnswerResult(result) {
      setPlayerInfo(prev => {
        const newInfo = prev ? { ...prev, score: prev.score + result.points, streak: result.streak, streakLevel: result.streakLevel } : prev;
        const timeRemaining = 30 - (Date.now() - gameState.startTime) / 1000;
        checkBadges('answer', { isCorrect: result.isCorrect, streak: result.streak, timeMs: Date.now() - gameState.startTime, timeRemaining });
        if (!result.isCorrect) {
          saveStats({ ...playerStats, errorsInRound: playerStats.errorsInRound + 1 });
        }
        return newInfo;
      });
    }

    function onUniversityOvertake(data) {
      setOvertakeMessage(`${data.uni1} supera a ${data.uni2}!`);
      setTimeout(() => setOvertakeMessage(null), 3000);
    }

    function onBracketUpdate(data) {
      setBracketData(data);
    }

    function playBracketSound() {
      if (!window.AudioContext && !window.webkitAudioContext) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 880;
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, 280);
    }

    function onBracketMessage(data) {
      setBracketAnnouncement(data.text);
      playBracketSound();
      setTimeout(() => setBracketAnnouncement(null), 3500);
    }

    function onDemoPlayersAdded(demoPlayers) {
      // Demo players are added to leaderboard automatically via leaderboardUpdate
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('gameStateUpdate', onGameStateUpdate);
    socket.on('leaderboardUpdate', onLeaderboardUpdate);
    socket.on('answerResult', onAnswerResult);
    socket.on('universityOvertake', onUniversityOvertake);
    socket.on('bracketUpdate', onBracketUpdate);
    socket.on('bracketMessage', onBracketMessage);
    socket.on('demoPlayersAdded', onDemoPlayersAdded);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('gameStateUpdate', onGameStateUpdate);
      socket.off('leaderboardUpdate', onLeaderboardUpdate);
      socket.off('answerResult', onAnswerResult);
      socket.off('universityOvertake', onUniversityOvertake);
      socket.off('bracketUpdate', onBracketUpdate);
      socket.off('bracketMessage', onBracketMessage);
      socket.off('demoPlayersAdded', onDemoPlayersAdded);
    };
  }, []);

  const handleJoin = (info) => {
    // Basic session ID logic
    const sessionId = localStorage.getItem('sessionId') || Math.random().toString(36).substring(7);
    localStorage.setItem('sessionId', sessionId);
    
    // Default score/streak
    const fullInfo = { ...info, sessionId, score: 0, streak: 0 };
    setPlayerInfo(fullInfo);
    setRole('player');
    socket.emit('playerJoin', fullInfo);
    checkBadges('joinGame');
  };

  const handleAdminLogin = () => {
    setRole('admin');
    socket.emit('adminConnect');
  };

  // Admin actions
  const onStart = () => socket.emit('adminNext');
  const onNext = () => socket.emit('adminNext');
  const onReveal = () => socket.emit('adminReveal');
  const onReset = () => {
    if (window.confirm("¿Estás seguro de que deseas eliminar a todos los jugadores y reiniciar el torneo?")) {
      socket.emit('adminReset');
    }
  };

  // Player actions
  const submitAnswer = (answer) => {
    socket.emit('submitAnswer', answer);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col pt-8 sm:pt-16 pb-12 px-4 relative overflow-hidden">
      
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-stitchOrange/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/10 blur-[120px] rounded-full pointer-events-none"></div>

      {/* Overtake Message */}
      {overtakeMessage && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 bg-red-600 text-white px-6 py-3 rounded-full font-bold animate-bounce">
          {overtakeMessage}
        </div>
      )}

      {bracketAnnouncement && (
        <div className="fixed top-28 left-1/2 transform -translate-x-1/2 z-50 bg-blue-700 text-white px-6 py-3 rounded-full font-bold animate-pulse">
          {bracketAnnouncement}
          <audio autoPlay>
            <source src="/triunfo.mp3" type="audio/mpeg" />
          </audio>
        </div>
      )}

      <header className="w-full max-w-5xl mx-auto mb-8 sm:mb-12 flex flex-col sm:flex-row items-center justify-between gap-4 z-10">
        <h1 className="text-4xl sm:text-5xl font-sans font-bold text-center sm:text-left flex flex-col">
          ¿Qué quiso decir?
          <span className="text-stitchOrange text-base sm:text-lg mt-1 font-sans tracking-[0.2em] uppercase">Liga Universitaria</span>
        </h1>
        
        {/* Status Indicator */}
        <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border ${isConnected ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
          <Activity size={14} className={isConnected ? "animate-pulse" : ""} />
          {isConnected ? 'En Línea' : 'Desconectado'}
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto z-10 flex flex-col lg:flex-row gap-8">
        
        {/* Main Content Area */}
        <div className="flex-1 transition-all duration-500">
          {!role && (
            <StartScreen onJoin={handleJoin} onAdminLogin={handleAdminLogin} unlockedBadges={playerStats.badges} />
          )}

          {role === 'admin' && (
            <AdminPanel 
              gameState={gameState} 
              leaderboard={leaderboard}
              bracketData={bracketData}
              onStart={onStart} 
              onNext={onNext}
              onReveal={onReveal}
              onReset={onReset}
            />
          )}

          {role === 'player' && (
            <GameScreen 
              gameState={gameState} 
              playerInfo={playerInfo}
              submitAnswer={submitAnswer} 
            />
          )}
        </div>

        {/* Sidebar / Leaderboard (only visible when logged in) */}
        {role && (
          <aside className="w-full lg:w-80 shrink-0">
            <Leaderboard leaderboardData={leaderboard} currentPlayerId={socket.id} />
          </aside>
        )}

      </main>
    </div>
  )
}

export default App
