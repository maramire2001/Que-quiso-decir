import { useState } from 'react';
import BadgeModal from './BadgeModal';
import { Trophy } from 'lucide-react';

const UNIVERSITIES = [
  "Universidad Autónoma",
  "Universidad Nacional",
  "Pontificia Universidad",
  "Instituto Tecnológico",
  "Otra"
];

export default function StartScreen({ onJoin, onAdminLogin, unlockedBadges = [] }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [uni, setUni] = useState(UNIVERSITIES[0]);
  const [faculty, setFaculty] = useState('');
  const [step, setStep] = useState(1); // 1 = code, 2 = registration
  const [showBadges, setShowBadges] = useState(false);

  const handleCodeSubmit = (e) => {
    e.preventDefault();
    if (code === 'ADMIN2026') {
      onAdminLogin();
      return;
    }
    if (code.trim().length > 0) {
      setStep(2);
    }
  };

  const handleRegister = (e) => {
    e.preventDefault();
    if (name && uni && faculty) {
      onJoin({ name, uni, faculty });
    }
  };

  return (
    <div className="w-full max-w-md mx-auto relative group">
      <div className="absolute -inset-1 bg-gradient-to-r from-stitchOrange to-orange-400 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
      <div className="glass-panel p-8 rounded-2xl relative">
        <div className="mb-6 p-4 bg-white/5 rounded-lg">
          <h3 className="text-lg font-sans font-bold text-stitchOrange mb-2">¿Cómo jugar?</h3>
          <p className="text-sm text-gray-300 mb-2">
            Traduce frases académicas complejas a términos simples. Elige la opción correcta lo más rápido posible para ganar puntos extra.
          </p>
          <p className="text-sm text-gray-300 mb-2">
            <strong>Botones principales:</strong> "Validar Código" para entrar, "Entrar al Lobby" para registrarte, luego selecciona tu respuesta en la ronda.
          </p>
          <p className="text-sm text-gray-300">
            <strong>La Verdad Desnuda:</strong> Una explicación honesta y directa de lo que realmente significa la frase académica.
          </p>
        </div>
        <h2 className="text-3xl font-sans text-center mb-6 font-bold">
          {step === 1 ? 'Ingreso al Torneo' : 'Registro de Jugador'}
        </h2>
        
        {step === 1 ? (
          <form onSubmit={handleCodeSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1 tracking-widest uppercase">Código de Torneo</label>
              <input 
                type="text" 
                value={code} 
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-stitchOrange transition-all text-center tracking-widest uppercase text-xl placeholder:text-gray-600 font-bold"
                placeholder="PROYECTO_X"
                required
              />
            </div>
            <button type="submit" className="w-full bg-stitchOrange hover:bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-colors shadow-[0_0_15px_rgba(255,102,0,0.5)] active:scale-[0.98]">
              Validar Código
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1 tracking-widest uppercase">Nickname o Nombre</label>
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-stitchOrange transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1 tracking-widest uppercase">Universidad / Institución</label>
              <select 
                value={uni}
                onChange={(e) => setUni(e.target.value)}
                className="w-full bg-[#111] border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-stitchOrange transition-all"
              >
                {UNIVERSITIES.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1 tracking-widest uppercase">Grupo o Facultad</label>
              <input 
                type="text" 
                value={faculty} 
                onChange={(e) => setFaculty(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-stitchOrange transition-all"
                required
              />
            </div>
            <button type="submit" className="w-full bg-stitchOrange hover:bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-colors shadow-[0_0_15px_rgba(255,102,0,0.5)] active:scale-[0.98] mt-4">
              Entrar al Lobby
            </button>
          </form>
        )}
        
        <button 
          onClick={() => setShowBadges(true)}
          className="w-full mt-4 bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <Trophy size={16} /> Ver Logros ({unlockedBadges.length}/5)
        </button>
      </div>
      
      <div className="text-center mt-6 text-sm text-gray-400 font-light">
        Desarrollada por el Dr. Mario A. Ramírez Barajas
      </div>
      
      <BadgeModal isOpen={showBadges} onClose={() => setShowBadges(false)} unlockedBadges={unlockedBadges} />
    </div>
  );
}
