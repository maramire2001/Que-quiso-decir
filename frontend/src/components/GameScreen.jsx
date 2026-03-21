import { useState, useEffect } from 'react';
import { AlertTriangle, Clock, TrendingUp } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export default function GameScreen({ gameState, playerInfo, submitAnswer }) {
  const [timeLeft, setTimeLeft] = useState(20);
  const [answerStatus, setAnswerStatus] = useState(null); // 'correct', 'incorrect', 'timeout'
  const [selectedOption, setSelectedOption] = useState(null);

  useEffect(() => {
    // Reset local state when a new question arrives
    if (gameState.phase === 'QUESTION') {
      setAnswerStatus(null);
      setSelectedOption(null);
    }
  }, [gameState.questionPayload?.phrase, gameState.phase]);

  useEffect(() => {
    if (gameState.phase !== 'QUESTION' || !gameState.startTime) return;
    
    // Timer interval
    const interval = setInterval(() => {
      const msElapsed = Date.now() - gameState.startTime;
      const secondsLeft = Math.max(0, 20 - Math.floor(msElapsed / 1000));
      setTimeLeft(secondsLeft);
      
      if (secondsLeft === 0 && !selectedOption) {
        setAnswerStatus('timeout');
      }
    }, 100);

    return () => clearInterval(interval);
  }, [gameState.phase, gameState.startTime, selectedOption]);

  const handleOptionSelect = (option) => {
    if (answerStatus || gameState.phase !== 'QUESTION') return;
    setSelectedOption(option);
    submitAnswer(option);
  };

  const isReveal = gameState.phase === 'REVEAL';
  const isCorrect = isReveal && gameState.correctAnswer === selectedOption;

  const getStreakDisplay = () => {
    const level = playerInfo?.streakLevel;
    if (!level || level === 'normal') return null;
    
    const displays = {
      hot: { text: 'Caliente 🔥', class: 'border-orange-500 animate-pulse' },
      onfire: { text: 'En Llamas 🔥🔥', class: 'border-red-500 animate-bounce' },
      unstoppable: { text: 'Imparable ⚡', class: 'border-purple-500 animate-pulse' },
      god: { text: 'Modo Dios 👑', class: 'border-yellow-500 animate-ping' }
    };
    
    return displays[level];
  };

  const streakDisplay = getStreakDisplay();

  return (
    <div className={cn("w-full max-w-2xl mx-auto pb-12", streakDisplay?.class)}>
      {streakDisplay && (
        <div className="text-center mb-4">
          <div className="inline-block bg-black/50 px-4 py-2 rounded-full border-2 text-white font-bold">
            {streakDisplay.text} (x{playerInfo?.streak >= 10 ? 3 : playerInfo?.streak >= 7 ? 2.5 : playerInfo?.streak >= 5 ? 2 : 1.5})
          </div>
        </div>
      )}
      {/* Player Header */}
      <div className="flex justify-between items-center mb-8 bg-white/5 border border-white/10 p-4 rounded-2xl">
        <div className="flex flex-col">
          <span className="text-xs tracking-widest uppercase text-gray-400">Jugador</span>
          <span className="font-bold text-lg">{playerInfo?.name}</span>
        </div>
        
        {playerInfo?.streak >= 3 && (
          <div className="flex items-center gap-1 bg-gradient-to-r from-orange-400 to-stitchOrange text-white px-3 py-1 rounded-full text-xs font-bold animate-pulse shadow-[0_0_15px_rgba(255,102,0,0.5)]">
            <TrendingUp size={14} /> RACHA x1.5
          </div>
        )}

        <div className="flex flex-col items-end">
          <span className="text-xs tracking-widest uppercase text-gray-400">Puntaje</span>
          <span className="font-bold text-xl text-stitchOrange">{playerInfo?.score}</span>
        </div>
      </div>

      {gameState.phase === 'WAITING' && (
        <div className="glass-panel p-12 rounded-3xl text-center space-y-4">
          <div className="w-16 h-16 border-4 border-stitchOrange/20 border-t-stitchOrange rounded-full animate-spin mx-auto mb-6"></div>
          <h2 className="text-2xl font-sans font-bold">Esperando al Investigador Principal...</h2>
          <p className="text-gray-400">La próxima ronda de traducciones comenzará pronto.</p>
        </div>
      )}

      {(gameState.phase === 'QUESTION' || isReveal) && (
        <div className="space-y-6">
          <div className="glass-panel p-8 rounded-3xl relative overflow-hidden">
             {/* Progress bar background for timer */}
             {gameState.phase === 'QUESTION' && (
               <div 
                 className="absolute top-0 left-0 h-1 bg-stitchOrange transition-all duration-[100ms] ease-linear"
                 style={{ width: `${(timeLeft / 20) * 100}%` }}
               />
             )}
             
            <div className="flex justify-between items-center mb-6">
              <span className="text-xs uppercase tracking-widest text-stitchOrange font-bold flex items-center gap-2">
                Frase del Investigador
              </span>
              {gameState.phase === 'QUESTION' && (
                <span className={cn(
                  "flex items-center gap-1 font-mono font-bold text-lg",
                  timeLeft <= 5 ? "text-red-500 animate-pulse" : "text-gray-300"
                )}>
                  <Clock size={16} className="mb-0.5" /> {timeLeft}s
                </span>
              )}
            </div>
            
            <h2 className="text-3xl sm:text-4xl font-sans leading-relaxed mb-6">
              "{gameState.questionPayload?.phrase}"
            </h2>
            
            <div className="grid grid-cols-1 gap-3">
              {gameState.questionPayload?.options.map((option, idx) => {
                const isSelected = selectedOption === option;
                const isCorrectOption = isReveal && gameState.correctAnswer === option;
                const isWrongSelection = isReveal && isSelected && !isCorrectOption;
                
                return (
                  <button
                    key={idx}
                    onClick={() => handleOptionSelect(option)}
                    disabled={selectedOption !== null || isReveal}
                    className={cn(
                      "text-left p-4 rounded-xl border transition-all duration-300 relative",
                      !isSelected && !isReveal && "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/30",
                      isSelected && !isReveal && "bg-stitchOrange border-transparent text-white shadow-lg glow-orange",
                      isCorrectOption && "bg-green-500/20 border-green-500 text-green-100 glow-green",
                      isWrongSelection && "bg-red-500/20 border-red-500 text-red-100",
                      isReveal && !isCorrectOption && !isWrongSelection && "opacity-40"
                    )}
                  >
                    <span className="block pr-8">{option}</span>
                    {isSelected && !isReveal && (
                      <span className="absolute top-1/2 right-4 -translate-y-1/2 w-3 h-3 rounded-full bg-white animate-pulse"></span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Reveal Phase Card */}
          {isReveal && (
            <div className={cn(
              "p-6 rounded-3xl border animate-in fade-in slide-in-from-bottom-8 duration-500",
              isCorrect ? "bg-green-500/10 border-green-500/30" : "bg-red-500/10 border-red-500/30"
            )}>
               <div className="flex items-start gap-4">
                 {isCorrect ? (
                   <div className="text-green-400 bg-green-500/20 p-3 rounded-full shrink-0">
                     <TrendingUp size={24} />
                   </div>
                 ) : (
                   <div className="text-red-400 bg-red-500/20 p-3 rounded-full shrink-0">
                     <AlertTriangle size={24} />
                   </div>
                 )}
                 
                 <div>
                   <h3 className={cn(
                     "text-lg font-bold mb-1",
                     isCorrect ? "text-green-400" : "text-red-400"
                   )}>
                     {isCorrect ? "¡Becario del mes!" : "Presupuesto de Investigación Bajo"}
                   </h3>
                   <div className="mt-4 pt-4 border-t border-white/10">
                     <p className="text-xs uppercase tracking-widest text-stitchOrange font-bold mb-2">Lo que realmente dicen (La Verdad Desnuda - explicación honesta):</p>
                     <p className="font-sans text-xl">"{gameState.theNakedTruth}"</p>
                   </div>
                 </div>
               </div>
            </div>
          )}
        </div>
      )}

      {gameState.phase === 'ROUND_END' && (
        <div className="glass-panel p-12 rounded-3xl text-center space-y-4">
          <h2 className="text-3xl font-sans font-bold text-stitchOrange">Fin de la Ronda {gameState.roundNumber}</h2>
          <p className="text-gray-300">Preguntas completadas: {gameState.questionsInRound}/{gameState.maxQuestionsPerRound}</p>
          <p className="text-gray-300">Esperando al Investigador Principal para la siguiente ronda...</p>
        </div>
      )}

      {gameState.phase === 'END' && (
        <div className="glass-panel p-12 rounded-3xl text-center space-y-4">
          <h2 className="text-3xl font-sans font-bold text-stitchOrange">Fin del Torneo</h2>
          <p className="text-gray-300">Revisa la tabla de clasificación para ver los resultados.</p>
        </div>
      )}
    </div>
  );
}
