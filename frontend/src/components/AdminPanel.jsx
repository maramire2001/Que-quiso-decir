import { useState, useEffect } from 'react';
import { Users, Play, SkipForward, RefreshCw, Eye } from 'lucide-react';
import { socket } from '../socket';
import Bracket from './Bracket';

export default function AdminPanel({ gameState, leaderboard, bracketData, onStart, onNext, onReveal, onReset }) {
  const [showQuestions, setShowQuestions] = useState(false);
  const [allQuestions, setAllQuestions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showBracketSetup, setShowBracketSetup] = useState(false);
  const [bracketMode, setBracketMode] = useState('individual');
  const [bracketSize, setBracketSize] = useState(0); // 0 = Auto
  const [teamAssignments, setTeamAssignments] = useState([]);
  const [demoMode, setDemoMode] = useState(false);
  const isWaiting = gameState.phase === 'WAITING' || gameState.phase === 'END';
  const isQuestion = gameState.phase === 'QUESTION';

  useEffect(() => {
    socket.on('allQuestions', (questions) => {
      setAllQuestions(questions);
    });
    return () => socket.off('allQuestions');
  }, []);

  const handleViewQuestions = () => {
    if (!showQuestions) {
      socket.emit('getAllQuestions');
    }
    setShowQuestions(!showQuestions);
  };

  const filteredQuestions = allQuestions.filter(q => {
    const matchesSearch = q['Frase del Investigador'].toLowerCase().includes(searchTerm.toLowerCase()) ||
                          q['Traducción simple'].toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || q['Categoría'] === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = [...new Set(allQuestions.map(q => q['Categoría']))];

  const formatTime = (ms) => {
    if (!ms) return "0s";
    return Math.floor((10000 - (Date.now() - ms)) / 1000) + "s";
  };
  return (
    <>
      <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-sans font-bold text-white flex items-center gap-3">
          <span className="bg-stitchOrange w-3 h-8 rounded-sm block"></span>
          Panel de Control - Host
        </h2>
        <button 
          onClick={handleViewQuestions}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
        >
          <Eye size={16} /> {showQuestions ? 'Ocultar' : 'Ver'} Preguntas
        </button>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => {
              const newDemoMode = !demoMode;
              setDemoMode(newDemoMode);
              socket.emit('toggleDemoMode', newDemoMode);
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-bold transition-colors ${
              demoMode 
                ? 'bg-purple-600/30 text-purple-200 border-purple-500/50' 
                : 'bg-gray-600/30 text-gray-400 border-gray-500/50 hover:bg-gray-600/50'
            }`}
          >
            🎭 Demo Mode {demoMode ? 'ON' : 'OFF'}
          </button>
          <button 
            onClick={onReset}
            className="text-red-400 hover:text-red-300 flex items-center gap-2 text-sm font-bold bg-white/5 px-3 py-1.5 rounded-lg border border-red-500/20"
          >
            <RefreshCw size={14} /> Resetear Jugadores
          </button>
          <div className="bg-white/5 border border-white/10 px-4 py-2 rounded-lg flex items-center gap-2 text-sm text-gray-400">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            Conectado
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* State Control Panel */}
        <div className="col-span-1 lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-2xl border-l-4 border-l-stitchOrange">
            <h3 className="text-xl font-bold mb-2">Estado Actual: <span className="text-stitchOrange">{gameState.phase}</span> - Ronda {gameState.roundNumber} (Pregunta {gameState.questionsInRound}/{gameState.maxQuestionsPerRound})</h3>
            
            {gameState.phase === 'QUESTION' && (
              <div className="my-4 bg-white/5 p-4 rounded-lg">
                <p className="text-sm text-gray-400 mb-1">Frase Activa:</p>
                <p className="text-xl font-sans">"{gameState.questionPayload?.phrase}"</p>
              </div>
            )}

            <div className="flex flex-wrap gap-4 mt-6">
              {isWaiting && bracketData ? (
                <button 
                  onClick={() => socket.emit('startBracket')}
                  className="flex items-center gap-2 bg-stitchOrange hover:bg-orange-600 text-white px-6 py-3 rounded-xl font-bold transition-transform active:scale-95 glow-orange"
                >
                  <Play size={20} />
                  Iniciar Bracket
                </button>
              ) : isWaiting ? (
                <button 
                  onClick={() => setShowBracketSetup(true)}
                  className="flex items-center gap-2 bg-stitchOrange hover:bg-orange-600 text-white px-6 py-3 rounded-xl font-bold transition-transform active:scale-95 glow-orange"
                >
                  <Play size={20} />
                  Configurar Bracket
                </button>
              ) : (
                <button 
                  onClick={onNext}
                  className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/10 px-6 py-3 rounded-xl font-bold transition-transform active:scale-95 text-white"
                >
                  <SkipForward size={20} />
                  Siguiente Frase / 10s
                </button>
              )}
              
              {isQuestion && (
                 <button 
                 onClick={onReveal}
                 className="flex items-center gap-2 bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/50 text-purple-200 px-6 py-3 rounded-xl font-bold transition-transform active:scale-95"
               >
                 Revelar Respuesta (Forzar)
               </button>
              )}
              {isQuestion && (
                <button 
                  onClick={() => socket.emit('adminPowerUp')}
                  className="flex items-center gap-2 bg-yellow-600/30 hover:bg-yellow-600/50 border border-yellow-500/50 text-yellow-200 px-6 py-3 rounded-xl font-bold transition-transform active:scale-95"
                >
                  ⚡ Power-up: Doble Puntos
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Heatmap/Stats */}
        <div className="col-span-1">
          <div className="glass-panel p-6 rounded-2xl h-full flex flex-col">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Users size={18} className="text-stitchOrange" /> Mapa de Calor Universitario
            </h3>
            
            <div className="flex-1 space-y-4 overflow-y-auto pr-2">
              {leaderboard?.uniScores && Object.keys(leaderboard.uniScores).length > 0 ? (
                Object.entries(leaderboard.uniScores)
                  .sort((a, b) => b[1] - a[1])
                  .map(([uni, score], index) => {
                    // Calculate visual bar width relative to the first place
                    const maxScore = Math.max(...Object.values(leaderboard.uniScores));
                    const widthPercent = maxScore > 0 ? (score / maxScore) * 100 : 0;
                    
                    return (
                      <div key={uni} className="w-full">
                         <div className="flex justify-between text-xs mb-1 text-gray-300">
                           <span className="truncate pr-2">{uni}</span>
                           <span className="font-bold text-stitchOrange">{score} pts</span>
                         </div>
                         <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                           <div 
                             className="h-full bg-gradient-to-r from-orange-600 to-stitchOrange rounded-full transition-all duration-1000"
                             style={{ width: `${widthPercent}%` }}
                           ></div>
                         </div>
                      </div>
                    )
                  })
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                  Esperando jugadores...
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {showQuestions && (
        <div className="glass-panel p-6 rounded-2xl">
          <h3 className="text-xl font-bold mb-4">Todas las Preguntas ({filteredQuestions.length})</h3>
          
          {/* Filtros */}
          <div className="flex gap-4 mb-4">
            <input
              type="text"
              placeholder="Buscar preguntas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 bg-white/5 border border-white/10 rounded-lg p-2 text-white placeholder-gray-400"
            />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-lg p-2 text-white"
            >
              <option value="">Todas las categorías</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          
          <div className="max-h-96 overflow-y-auto space-y-4">
            {filteredQuestions.map((q, idx) => (
              <div key={idx} className="bg-white/5 p-4 rounded-lg">
                <p className="font-bold text-stitchOrange">Pregunta {idx + 1}:</p>
                <p className="text-white mb-2">"{q['Frase del Investigador']}"</p>
                <p className="text-green-400 text-sm">Respuesta: {q['Traducción simple']}</p>
                <p className="text-gray-400 text-sm">Categoría: {q['Categoría']}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bracket Visualization */}
      {bracketData && (
        <div className="glass-panel p-6 rounded-2xl">
          <div className="text-sm text-gray-300 mb-3">
            Bracket: {bracketData.mode || 'N/D'} | Participantes: {bracketData.size || 0} | Ronda actual: {bracketData.currentRound + 1}
          </div>
          <Bracket bracketData={bracketData} gameState={gameState} />
        </div>
      )}

      {/* Bracket Setup Modal */}
      {showBracketSetup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-900 p-6 rounded-2xl max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">Configurar Bracket Eliminatorio</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-2">Modo de Competencia</label>
                <select 
                  value={bracketMode} 
                  onChange={(e) => setBracketMode(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-white"
                >
                  <option value="individual">Individual</option>
                  <option value="teams">Equipos Internos</option>
                  <option value="university">Universitario</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-bold mb-2">Tamaño del Bracket</label>
                <select 
                  value={bracketSize} 
                  onChange={(e) => setBracketSize(parseInt(e.target.value))}
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-white"
                >
                  <option value={0}>Auto (según jugadores actuales)</option>
                  <option value={4}>4 Participantes</option>
                  <option value={8}>8 Participantes</option>
                  <option value={16}>16 Participantes</option>
                  <option value={32}>32 Participantes</option>
                  <option value={64}>64 Participantes</option>
                </select>
                <p className="text-xs text-gray-400 mt-1">Si eliges Auto, el servidor ajusta al siguiente power-of-two.</p>
              </div>
              
              {bracketMode === 'teams' && (
                <div>
                  <label className="block text-sm font-bold mb-2">Asignar Equipos</label>
                  <p className="text-xs text-gray-400 mb-2">Los equipos se asignarán aleatoriamente por ahora.</p>
                </div>
              )}
            </div>
            
            <div className="flex gap-4 mt-6">
              <button 
                onClick={() => setShowBracketSetup(false)}
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  socket.emit('setBracketMode', { mode: bracketMode, size: bracketSize });
                  setShowBracketSetup(false);
                }}
                className="flex-1 bg-stitchOrange hover:bg-orange-600 text-white px-4 py-2 rounded-lg"
              >
                Configurar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  )
}
