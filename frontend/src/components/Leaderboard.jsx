import { Trophy, Medal, Award, Building2 } from 'lucide-react';

export default function Leaderboard({ leaderboardData, currentPlayerId }) {
  if (!leaderboardData) return null;
  const { top5 = [], uniScores = {} } = leaderboardData;

  const topUnis = Object.entries(uniScores).sort((a, b) => b[1] - a[1]);

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      
      {/* Top Players Panel */}
      <div className="glass-panel p-6 rounded-3xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Trophy size={120} />
        </div>
        
        <h3 className="text-xl font-serif font-bold mb-6 flex items-center gap-2 relative z-10 text-stitchOrange">
          <Medal size={24} /> Top 5 Investigadores
        </h3>
        
        <div className="space-y-3 relative z-10">
          {top5.map((player, index) => {
            const isMe = player.id === currentPlayerId;
            return (
              <div 
                key={player.id} 
                className={`flex items-center justify-between p-3 rounded-xl transition-colors ${
                  isMe ? 'bg-stitchOrange/20 border border-stitchOrange/50' : 'bg-white/5 border border-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-6 text-center font-bold ${index === 0 ? 'text-yellow-400' : index === 1 ? 'text-gray-300' : index === 2 ? 'text-amber-600' : 'text-gray-500'}`}>
                    #{index + 1}
                  </span>
                  <div>
                    <p className="font-bold text-sm">{player.name} {isMe && '(Tú)'}</p>
                    <p className="text-xs text-gray-400 truncate w-32">{player.uni}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-stitchOrange">{player.score}</span>
                  <span className="text-xs text-gray-500 block">pts</span>
                </div>
              </div>
            )
          })}
          
          {top5.length === 0 && (
            <p className="text-gray-500 text-center italic py-4">Sin datos de clasificación aún.</p>
          )}
        </div>
      </div>

      {/* University Ranking Panel */}
      <div className="glass-panel p-6 rounded-3xl">
         <h3 className="text-xl font-serif font-bold mb-6 flex items-center gap-2">
          <Building2 size={24} className="text-blue-400" /> Liga Universitaria
        </h3>
        <div className="space-y-4">
          {topUnis.map(([uni, score], index) => (
             <div key={uni} className="flex flex-col gap-1">
               <div className="flex justify-between text-sm">
                 <span className="font-bold">{index + 1}. {uni}</span>
                 <span className="text-gray-400">{score} pts</span>
               </div>
               <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                 <div 
                   className="h-full bg-blue-500 rounded-full"
                   style={{ 
                     width: topUnis[0][1] > 0 ? `${(score / topUnis[0][1]) * 100}%` : '0%'
                   }}
                 ></div>
               </div>
             </div>
          ))}

          {topUnis.length === 0 && (
            <p className="text-gray-500 text-center italic py-4">Aún no hay instituciones registradas.</p>
          )}
        </div>
      </div>

    </div>
  );
}
