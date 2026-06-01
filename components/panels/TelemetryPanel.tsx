/**
 * Painel de Telemetria e Informações
 * Exibe dados em tempo real dos drones
 */

'use client';

import { useSimulationStore } from '@/store/simulation';
import { FaBatteryFull, FaThermometerHalf, FaBroadcastTower, FaExclamationCircle } from 'react-icons/fa';

interface TelemetryPanelProps {
  selectedDroneId?: string | null;
}

export function TelemetryPanel({ selectedDroneId }: TelemetryPanelProps) {
  const { swarm } = useSimulationStore();

  if (!swarm || !selectedDroneId) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 border border-cyan-500/20">
        <p className="text-gray-500">Selecione um drone para ver telemetria</p>
      </div>
    );
  }

  const drone = swarm.getDrone(selectedDroneId);
  if (!drone) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 border border-cyan-500/20">
        <p className="text-gray-500">Drone não encontrado</p>
      </div>
    );
  }

  const telemetry = drone.state;
  const isArmed = drone.isArmed();
  const batteryColor = telemetry.battery > 50 ? 'text-green-400' : telemetry.battery > 20 ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="flex flex-col h-full bg-gray-900 text-gray-100 border border-cyan-500/20">
      {/* Header */}
      <div className="bg-gray-800 border-b border-cyan-500/20 p-4">
        <div className="flex items-center gap-3">
          <div
            className="w-4 h-4 rounded-full"
            style={{
              backgroundColor: `rgb(${drone.config.color[0] * 255}, ${drone.config.color[1] * 255}, ${drone.config.color[2] * 255})`,
            }}
          />
          <div>
            <h3 className="text-lg font-semibold text-cyan-400">{drone.config.displayName}</h3>
            <p className="text-xs text-gray-400">{drone.id}</p>
          </div>
          <div className="ml-auto">
            <span
              className={`px-3 py-1 rounded text-xs font-medium ${
                isArmed ? 'bg-red-900 text-red-300' : 'bg-gray-700 text-gray-300'
              }`}
            >
              {isArmed ? 'ARMADO' : 'DESARMADO'}
            </span>
          </div>
        </div>
      </div>

      {/* Telemetry Grid */}
      <div className="flex-1 overflow-auto p-4 grid grid-cols-2 gap-4">
        {/* Posição */}
        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3">
          <p className="text-xs text-gray-500 mb-2">X</p>
          <p className="text-lg font-mono text-cyan-300">{telemetry.position.x.toFixed(2)} m</p>
        </div>

        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3">
          <p className="text-xs text-gray-500 mb-2">Y</p>
          <p className="text-lg font-mono text-cyan-300">{telemetry.position.y.toFixed(2)} m</p>
        </div>

        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3">
          <p className="text-xs text-gray-500 mb-2">Z (Altitude)</p>
          <p className="text-lg font-mono text-cyan-300">{telemetry.position.z.toFixed(2)} m</p>
        </div>

        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3">
          <p className="text-xs text-gray-500 mb-2">Velocidade</p>
          <p className="text-lg font-mono text-cyan-300">{telemetry.speed.toFixed(2)} m/s</p>
        </div>

        {/* Rotação */}
        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3">
          <p className="text-xs text-gray-500 mb-2">Roll</p>
          <p className="text-lg font-mono text-cyan-300">{telemetry.rotation.roll.toFixed(1)}°</p>
        </div>

        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3">
          <p className="text-xs text-gray-500 mb-2">Pitch</p>
          <p className="text-lg font-mono text-cyan-300">{telemetry.rotation.pitch.toFixed(1)}°</p>
        </div>

        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3">
          <p className="text-xs text-gray-500 mb-2">Yaw</p>
          <p className="text-lg font-mono text-cyan-300">{telemetry.rotation.yaw.toFixed(1)}°</p>
        </div>

        {/* Bateria */}
        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3 col-span-2">
          <div className="flex items-center gap-2 mb-2">
            <FaBatteryFull size={16} className={batteryColor} />
            <p className="text-xs text-gray-500">Bateria</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-gray-700 rounded-full h-2">
              <div
                className={`h-full rounded-full transition-all ${
                  telemetry.battery > 50
                    ? 'bg-green-500'
                    : telemetry.battery > 20
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                }`}
                style={{ width: `${telemetry.battery}%` }}
              />
            </div>
            <p className={`text-lg font-mono ${batteryColor}`}>{telemetry.battery.toFixed(1)}%</p>
          </div>
        </div>

        {/* Temperatura */}
        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3 col-span-2">
          <div className="flex items-center gap-2 mb-2">
            <FaThermometerHalf size={16} className="text-orange-400" />
            <p className="text-xs text-gray-500">Temperatura</p>
          </div>
          <p className="text-lg font-mono text-orange-400">{telemetry.temperature.toFixed(1)}°C</p>
        </div>

        {/* Status */}
        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3 col-span-2">
          <p className="text-xs text-gray-500 mb-2">Status</p>
          <p className="text-lg font-mono text-cyan-300 capitalize">{telemetry.status}</p>
        </div>

        {/* Modo de Voo */}
        <div className="bg-gray-800 border border-cyan-500/20 rounded p-3 col-span-2">
          <div className="flex items-center gap-2 mb-2">
            <FaBroadcastTower size={16} className="text-purple-400" />
            <p className="text-xs text-gray-500">Modo de Voo</p>
          </div>
          <p className="text-lg font-mono text-purple-400">{telemetry.flightMode}</p>
        </div>

        {/* Danos */}
        {telemetry.damage > 0 && (
          <div className="bg-gray-800 border border-red-500/50 rounded p-3 col-span-2">
            <div className="flex items-center gap-2 mb-2">
              <FaExclamationCircle size={16} className="text-red-400" />
              <p className="text-xs text-gray-500">Danos</p>
            </div>
            <p className="text-lg font-mono text-red-400">{telemetry.damage.toFixed(1)}%</p>
          </div>
        )}
      </div>

      {/* Footer with modules */}
      {drone.config.modules && drone.config.modules.length > 0 && (
        <div className="bg-gray-800 border-t border-cyan-500/20 p-4">
          <p className="text-xs text-gray-500 mb-2">Módulos</p>
          <div className="flex flex-wrap gap-1">
            {drone.config.modules.map((module) => (
              <span key={module} className="bg-gray-700 text-cyan-300 text-xs px-2 py-1 rounded">
                {module}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
