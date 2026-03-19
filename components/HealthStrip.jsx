import { useEffect, useState } from 'react';

const FIRE_THRESHOLD = 3; // High escalations that trigger "on fire" status

export default function HealthStrip({ health, lastUpdated }) {
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 600);
    return () => clearTimeout(t);
  }, [lastUpdated]);

  if (!health) return null;

  const isOnFire = (health.high_total || 0) >= FIRE_THRESHOLD || (health.blocked_total || 0) >= 2;
  const isHealthy = (health.high_total || 0) === 0 && (health.blocked_total || 0) === 0;

  const statusColor = isOnFire
    ? 'from-red-900/80 to-red-950/80 border-red-700'
    : isHealthy
    ? 'from-emerald-900/50 to-gray-900/80 border-emerald-700'
    : 'from-amber-900/50 to-gray-900/80 border-amber-700';

  const statusText = isOnFire ? '🔥 CRITICAL — Action Required Now' : isHealthy ? '✅ All Clear' : '⚠️ Needs Attention';
  const statusTextColor = isOnFire ? 'text-red-300' : isHealthy ? 'text-emerald-300' : 'text-amber-300';

  return (
    <div
      className={`w-full bg-gradient-to-r ${statusColor} border-b backdrop-blur-sm transition-all duration-500 ${
        pulse ? 'opacity-80' : 'opacity-100'
      }`}
    >
      <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-3">
        {/* Status */}
        <div className="flex items-center gap-3">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              isOnFire ? 'bg-red-400 animate-pulse' : isHealthy ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
            }`}
          />
          <span className={`font-bold text-sm tracking-wide ${statusTextColor}`}>{statusText}</span>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 flex-wrap">
          <Stat label="Total" value={health.total || 0} color="text-gray-300" />
          <div className="w-px h-4 bg-gray-600" />
          <Stat label="High" value={health.high_total || 0} color="text-red-400" bold />
          <Stat label="Medium" value={health.medium_total || 0} color="text-amber-400" />
          <Stat label="Low" value={health.low_total || 0} color="text-emerald-400" />
          <div className="w-px h-4 bg-gray-600" />
          <Stat label="Blocked" value={health.blocked_total || 0} color="text-red-300" bold />
          <Stat label="Open" value={health.open_total || 0} color="text-blue-300" />
          {(health.pending_ai || 0) > 0 && (
            <>
              <div className="w-px h-4 bg-gray-600" />
              <Stat label="AI Pending" value={health.pending_ai} color="text-purple-400" />
            </>
          )}
        </div>

        {/* Last updated */}
        {lastUpdated && (
          <span className="text-xs text-gray-500">
            Updated {new Date(lastUpdated).toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, color, bold }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`${bold ? 'text-base font-black' : 'text-sm font-semibold'} ${color}`}>{value}</span>
      <span className="text-xs text-gray-500">{label}</span>
    </div>
  );
}
