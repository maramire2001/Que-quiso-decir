import { useState, useEffect } from 'react';
import { socket } from './socket';
import StartScreen from './components/StartScreen';
import AdminPanel from './components/AdminPanel';
import GameScreen from './components/GameScreen';
import Leaderboard from './components/Leaderboard';
import { Activity } from 'lucide-react';

function App() {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [role, setRole] = useState(null); // 'admin' or 'player'
  const [gameState, setGameState] = useState({ phase: 'WAITING' });
  const [leaderboard, setLeaderboard] = useState({});
  const [playerInfo, setPlayerInfo] = useState(null);

  useEffect(() => {
    function onConnect() {
      setIsConnected(true);
    }
    function onDisconnect() {
      setIsConnected(false);
    }
    function onGameStateUpdate(state) {
      setGameState(state);
    }
    function onLeaderboardUpdate(data) {
      setLeaderboard(data);
    }
    function onAnswerResult(result) {
      setPlayerInfo(prev => prev ? { ...prev, score: prev.score + result.points, streak: result.streak } : prev);
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('gameStateUpdate', onGameStateUpdate);
    socket.on('leaderboardUpdate', onLeaderboardUpdate);
    socket.on('answerResult', onAnswerResult);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('gameStateUpdate', onGameStateUpdate);
      socket.off('leaderboardUpdate', onLeaderboardUpdate);
      socket.off('answerResult', onAnswerResult);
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
  };

  const handleAdminLogin = () => {
    setRole('admin');
    socket.emit('adminConnect');
  };

  // Admin actions
  const onStart = () => socket.emit('adminStart');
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

      <header className="w-full max-w-5xl mx-auto mb-8 sm:mb-12 flex flex-col sm:flex-row items-center justify-between gap-4 z-10">
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-center sm:text-left flex flex-col">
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
            <StartScreen onJoin={handleJoin} onAdminLogin={handleAdminLogin} />
          )}

          {role === 'admin' && (
            <AdminPanel 
              gameState={gameState} 
              leaderboard={leaderboard}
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
