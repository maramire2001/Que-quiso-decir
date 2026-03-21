import React from 'react';

export default function Bracket({ bracketData, gameState }) {
  if (!bracketData) return null;

  const { rounds, currentRound } = bracketData;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-white text-center">
        Bracket Eliminatorio - Ronda {currentRound + 1}
      </h2>
      
      <div className="flex justify-center space-x-8 overflow-x-auto">
        {rounds.map((round, roundIndex) => (
          <div key={roundIndex} className="flex flex-col space-y-4">
            <h3 className="text-center text-sm font-bold text-gray-400">
              {roundIndex === rounds.length - 1 ? 'Final' : 
               roundIndex === rounds.length - 2 ? 'Semifinales' :
               `Ronda ${roundIndex + 1}`}
            </h3>
            {round.map((matchup, matchIndex) => (
              <div key={matchIndex} className="bg-white/5 border border-white/10 rounded-lg p-4 min-w-48">
                <div className={`text-sm ${matchup.p1 && matchup.winner?.id === matchup.p1.id ? 'text-stitchOrange font-bold' : 'text-gray-300'}`}>
                  {matchup.p1 ? matchup.p1.name : 'BYE'}
                </div>
                <div className="text-center text-xs text-gray-500 my-1">vs</div>
                <div className={`text-sm ${matchup.p2 && matchup.winner?.id === matchup.p2.id ? 'text-stitchOrange font-bold' : 'text-gray-300'}`}>
                  {matchup.p2 ? matchup.p2.name : 'BYE'}
                </div>
                {matchup.winner && (
                  <div className="text-center text-xs text-green-400 mt-2">
                    Ganador: {matchup.winner.name}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}