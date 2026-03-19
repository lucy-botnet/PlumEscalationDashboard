const MAX_LOAD = 8; // More than this = overloaded AM

function WorkloadBar({ value, max, color }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className="flex-1 bg-gray-800 rounded-full h-2">
      <div
        className={`h-2 rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function OwnershipView({ ownership, escalations }) {
  if (!ownership || ownership.length === 0) {
    return (
      <div className="text-center text-gray-500 py-16">No ownership data available.</div>
    );
  }

  // Find unassigned escalations
  const unassigned = escalations?.filter((e) => !e.assigned_to) || [];

  return (
    <div className="space-y-6">
      {/* Unassigned alert */}
      {unassigned.length > 0 && (
        <div className="bg-red-900/20 border border-red-700/40 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-red-400 font-bold">⚠ {unassigned.length} Unassigned Escalation{unassigned.length > 1 ? 's' : ''}</span>
            <span className="text-xs text-gray-500">— needs AM allocation</span>
          </div>
          <div className="space-y-1">
            {unassigned.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-center gap-3">
                <span
                  className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                    e.priority_bucket === 'High'
                      ? 'bg-red-500/30 text-red-300'
                      : e.priority_bucket === 'Medium'
                      ? 'bg-amber-500/30 text-amber-300'
                      : 'bg-gray-600/30 text-gray-400'
                  }`}
                >
                  {e.total_score}
                </span>
                <span className="text-sm text-gray-300 truncate">{e.account_name}</span>
                <span className="text-xs text-gray-500 truncate">{e.subject}</span>
              </div>
            ))}
            {unassigned.length > 5 && (
              <p className="text-xs text-gray-500 mt-1">+{unassigned.length - 5} more</p>
            )}
          </div>
        </div>
      )}

      {/* AM workload table */}
      <div>
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">
          Account Manager Workloads
        </h3>
        <div className="space-y-3">
          {ownership
            .filter((o) => o.assigned_to)
            .map((o) => {
              const isOverloaded = o.total > MAX_LOAD;
              const hasBlocked = o.blocked_count > 0;

              return (
                <div
                  key={o.assigned_to}
                  className={`bg-gray-900 rounded-xl border p-4 transition-colors ${
                    isOverloaded
                      ? 'border-amber-700/50'
                      : hasBlocked
                      ? 'border-red-700/50'
                      : 'border-gray-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-plum-700/40 flex items-center justify-center text-plum-300 font-bold text-sm">
                        {o.assigned_to.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-white text-sm">{o.assigned_to}</p>
                        <p className="text-xs text-gray-500">{o.total} escalations</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isOverloaded && (
                        <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Overloaded
                        </span>
                      )}
                      {hasBlocked && (
                        <span className="text-xs px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                          {o.blocked_count} Blocked
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Priority breakdown bars */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-16">High</span>
                      <WorkloadBar value={o.high_count} max={o.total || 1} color="bg-red-500" />
                      <span className="text-xs text-red-400 font-semibold w-4">{o.high_count}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-16">Medium</span>
                      <WorkloadBar value={o.medium_count} max={o.total || 1} color="bg-amber-500" />
                      <span className="text-xs text-amber-400 font-semibold w-4">{o.medium_count}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-16">Low</span>
                      <WorkloadBar value={o.low_count} max={o.total || 1} color="bg-emerald-500" />
                      <span className="text-xs text-emerald-400 font-semibold w-4">{o.low_count}</span>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
