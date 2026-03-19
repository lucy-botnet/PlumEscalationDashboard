const MAX_LOAD = 8;

function initials(name) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

function MiniBar({ value, total, color }) {
  const pct = total > 0 ? Math.min((value / total) * 100, 100) : 0;
  return (
    <div className="flex-1 bg-gray-800 rounded-full h-1.5">
      <div className={`h-1.5 rounded-full ${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function OwnershipView({ ownership, escalations }) {
  if (!ownership || ownership.length === 0) {
    return <div className="text-center text-gray-500 py-16">No ownership data available.</div>;
  }

  const unassigned = escalations?.filter((e) => !e.assigned_to) || [];
  const assigned   = ownership.filter((o) => o.assigned_to);

  return (
    <div className="space-y-5">
      {/* Unassigned alert */}
      {unassigned.length > 0 && (
        <div className="bg-amber-900/15 border border-amber-700/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-amber-400 font-bold text-sm">
              ⚠ {unassigned.length} Unassigned Escalation{unassigned.length > 1 ? 's' : ''}
            </span>
            <span className="text-xs text-gray-500">— needs AM allocation</span>
          </div>
          <div className="space-y-1.5">
            {unassigned.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-center gap-3">
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded tabular-nums ${
                  e.priority_bucket === 'High'
                    ? 'bg-red-500/25 text-red-300'
                    : e.priority_bucket === 'Medium'
                    ? 'bg-amber-500/25 text-amber-300'
                    : 'bg-gray-600/25 text-gray-400'
                }`}>
                  {e.total_score}
                </span>
                <span className="text-sm text-gray-300 font-medium">{e.account_name}</span>
                <span className="text-xs text-gray-500 truncate flex-1 min-w-0">{e.subject}</span>
              </div>
            ))}
            {unassigned.length > 5 && (
              <p className="text-xs text-gray-500 pt-0.5">+{unassigned.length - 5} more</p>
            )}
          </div>
        </div>
      )}

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryTile label="Account Managers" value={assigned.length}                          color="text-plum-400" />
        <SummaryTile label="Overloaded AMs"   value={assigned.filter((o) => o.total > MAX_LOAD).length} color="text-amber-400" />
        <SummaryTile label="AMs with Blocked" value={assigned.filter((o) => o.blocked_count > 0).length} color="text-red-400" />
        <SummaryTile label="Unassigned"       value={unassigned.length}                         color="text-orange-400" />
      </div>

      {/* AM workload cards */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
          Account Manager Workloads
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {assigned
            .sort((a, b) => b.total - a.total)
            .map((o) => {
              const isOverloaded = o.total > MAX_LOAD;
              const hasBlocked   = o.blocked_count > 0;

              return (
                <div
                  key={o.assigned_to}
                  className={`bg-gray-900 rounded-xl border p-4 transition-colors ${
                    isOverloaded ? 'border-amber-700/40' : hasBlocked ? 'border-red-800/40' : 'border-gray-800'
                  }`}
                >
                  {/* AM header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-plum-700/30 border border-plum-600/30 flex items-center justify-center text-plum-300 font-black text-sm flex-shrink-0">
                        {initials(o.assigned_to)}
                      </div>
                      <div>
                        <p className="font-semibold text-white text-sm">{o.assigned_to}</p>
                        <p className="text-xs text-gray-500">{o.total} escalation{o.total !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isOverloaded && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-600/30 font-medium">
                          Overloaded
                        </span>
                      )}
                      {hasBlocked && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-300 border border-red-600/30 font-medium">
                          {o.blocked_count} Blocked
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Priority breakdown */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 w-14 flex-shrink-0">High</span>
                      <MiniBar value={o.high_count}   total={o.total} color="bg-red-500" />
                      <span className="text-xs text-red-400 font-semibold w-4 text-right tabular-nums">{o.high_count}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 w-14 flex-shrink-0">Medium</span>
                      <MiniBar value={o.medium_count} total={o.total} color="bg-amber-500" />
                      <span className="text-xs text-amber-400 font-semibold w-4 text-right tabular-nums">{o.medium_count}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 w-14 flex-shrink-0">Low</span>
                      <MiniBar value={o.low_count}    total={o.total} color="bg-emerald-500" />
                      <span className="text-xs text-emerald-400 font-semibold w-4 text-right tabular-nums">{o.low_count}</span>
                    </div>
                  </div>

                  {/* Load bar */}
                  <div className="mt-3 pt-3 border-t border-gray-800">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Load</span>
                      <span className={isOverloaded ? 'text-amber-400 font-semibold' : ''}>{o.total}/{MAX_LOAD} max</span>
                    </div>
                    <div className="bg-gray-800 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-all duration-500 ${isOverloaded ? 'bg-amber-500' : 'bg-plum-500'}`}
                        style={{ width: `${Math.min((o.total / MAX_LOAD) * 100, 100)}%` }}
                      />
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

function SummaryTile({ label, value, color }) {
  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
      <div className={`text-2xl font-black tabular-nums ${value > 0 ? color : 'text-gray-600'}`}>{value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}
