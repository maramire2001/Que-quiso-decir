import { useState } from 'react';
import { Trophy, X } from 'lucide-react';

const BADGES = {
  firstGame: { id: 'firstGame', name: 'Primer Juego', description: 'Juega tu primera partida', icon: '🎮' },
  streak5: { id: 'streak5', name: 'Racha de 5', description: 'Consigue 5 respuestas correctas seguidas', icon: '🔥' },
  lightning: { id: 'lightning', name: 'Velocidad Relámpago', description: 'Responde correctamente en menos de 3 segundos', icon: '⚡' },
  perfect: { id: 'perfect', name: 'Perfecto', description: 'Completa una ronda sin errores', icon: '💎' },
  veteran: { id: 'veteran', name: '10 Partidas', description: 'Juega 10 partidas', icon: '🏆' },
};

export default function BadgeModal({ isOpen, onClose, unlockedBadges }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="glass-panel p-6 rounded-2xl max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Trophy className="text-yellow-400" /> Logros Desbloqueados
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <div className="space-y-3">
          {Object.values(BADGES).map(badge => {
            const isUnlocked = unlockedBadges.includes(badge.id);
            return (
              <div 
                key={badge.id} 
                className={`p-4 rounded-lg border ${isUnlocked ? 'border-yellow-400 bg-yellow-400/10' : 'border-gray-600 bg-gray-800/50'}`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{badge.icon}</span>
                  <div className="flex-1">
                    <h3 className={`font-bold ${isUnlocked ? 'text-yellow-400' : 'text-gray-400'}`}>
                      {badge.name}
                    </h3>
                    <p className="text-sm text-gray-300">{badge.description}</p>
                  </div>
                  {isUnlocked && <span className="text-green-400">✓</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}