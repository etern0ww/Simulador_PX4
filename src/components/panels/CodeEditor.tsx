/**
 * Painel de Editor de Código
 * Interface para programar missões de drones
 */

'use client';

import { useState } from 'react';
import { useSimulationStore } from '@/store/simulation';
import { FaPlay, FaCopy, FaTrashAlt, FaChevronDown } from 'react-icons/fa';

const MISSION_PRESETS = {
  matrix_patrol: `// MATRIX PATROL - enxame triangular
arm()
mode("OFFBOARD")
takeoff(4.5)
goto(4.5, 0, 5.4, 2.4)
goto(4.5, 4.5, 5.8, 2.4)
goto(-4.5, 4.5, 5.2, 2.2)
goto(-4.5, -2.5, 4.8, 2.2)
orbit(2.5, 270, 5.5, 5.2)`,

  physics_test: `// TESTE FÍSICO
arm()
takeoff(3)
goto(10, 0, 5, 3)
goto(0, 10, 7, 3)
goto(-10, 0, 5, 3)
goto(0, -10, 3, 2)
rtl()`,

  swarm_orbit: `// ÓRBITA DE ENXAME
Dh1.arm()
Dh2.arm()
Dh3.arm()
Dh1.takeoff(5)
Dh2.takeoff(5)
Dh3.takeoff(5)
Dh1.orbit(3, 0, 10, 5)
Dh2.orbit(3, 120, 10, 5)
Dh3.orbit(3, 240, 10, 5)`,

  recon_sweep: `// VARREDURA RECON
arm()
mode("OFFBOARD")
takeoff(6)
goto(-15, -15, 8, 5)
goto(15, -15, 8, 5)
goto(15, 15, 8, 5)
goto(-15, 15, 8, 5)
rtl()`,
};

interface CodeEditorProps {
  onExecute?: (code: string) => void;
}

export function CodeEditor({ onExecute }: CodeEditorProps) {
  const { codeEditorContent, setCodeEditorContent, selectedMissionPreset, setSelectedMissionPreset } =
    useSimulationStore();
  const [copied, setCopied] = useState(false);

  const handleLoadPreset = (preset: keyof typeof MISSION_PRESETS) => {
    const code = MISSION_PRESETS[preset];
    setCodeEditorContent(code);
    setSelectedMissionPreset(preset);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(codeEditorContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 text-gray-100 border border-cyan-500/20">
      {/* Header */}
      <div className="bg-gray-800 border-b border-cyan-500/20 p-4">
        <h3 className="text-lg font-semibold text-cyan-400 mb-3">Código PX4 Programado</h3>

        {/* Preset Selector */}
        <div className="flex gap-2 mb-3">
          <label className="text-sm text-gray-400">Missão Pronta:</label>
          <select
            value={selectedMissionPreset}
            onChange={(e) => handleLoadPreset(e.target.value as keyof typeof MISSION_PRESETS)}
            className="bg-gray-700 border border-cyan-500/30 text-cyan-300 px-3 py-1 rounded text-sm"
          >
            <option value="matrix_patrol">Patrulha Matrix</option>
            <option value="physics_test">Teste Físico</option>
            <option value="swarm_orbit">Órbita de Enxame</option>
            <option value="recon_sweep">Varredura Recon</option>
          </select>

          <button
            onClick={() => handleLoadPreset(selectedMissionPreset as keyof typeof MISSION_PRESETS)}
            className="bg-cyan-600 hover:bg-cyan-500 text-black px-3 py-1 rounded text-sm font-medium transition-colors flex items-center gap-2"
          >
            <FaChevronDown size={14} />
            Gerar código
          </button>
        </div>

        {/* Quick Commands */}
        <div className="flex flex-wrap gap-1">
          {['arm', 'takeoff', 'goto', 'orbit', 'pickup', 'drop', 'rtl'].map((cmd) => (
            <button
              key={cmd}
              onClick={() => {
                const newCode = codeEditorContent + `${cmd}()\n`;
                setCodeEditorContent(newCode);
              }}
              className="bg-gray-700 hover:bg-gray-600 text-cyan-300 px-2 py-1 rounded text-xs transition-colors"
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>

      {/* Editor Textarea */}
      <textarea
        value={codeEditorContent}
        onChange={(e) => setCodeEditorContent(e.target.value)}
        className="flex-1 bg-gray-900 text-cyan-300 font-mono text-sm p-4 border-none outline-none resize-none"
        placeholder="// Digite ou gere código de missão aqui..."
        spellCheck={false}
      />

      {/* Footer with buttons */}
      <div className="bg-gray-800 border-t border-cyan-500/20 p-4 flex gap-2">
        <button
          onClick={() => onExecute?.(codeEditorContent)}
          className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-black px-4 py-2 rounded font-medium transition-colors flex items-center justify-center gap-2"
        >
          <FaPlay size={16} />
          Executar
        </button>

        <button
          onClick={handleCopyCode}
          className="bg-gray-700 hover:bg-gray-600 text-cyan-300 px-4 py-2 rounded font-medium transition-colors flex items-center gap-2"
        >
          <FaCopy size={16} />
          {copied ? 'Copiado!' : 'Copiar'}
        </button>

        <button
          onClick={() => setCodeEditorContent('')}
          className="bg-gray-700 hover:bg-gray-600 text-cyan-300 px-4 py-2 rounded font-medium transition-colors flex items-center gap-2"
        >
          <FaTrashAlt size={16} />
          Limpar
        </button>
      </div>
    </div>
  );
}
