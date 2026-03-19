function Bar({ value, max, color, label, count }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-400 w-24 flex-shrink-0 truncate">{label}</span>
      <div className="flex-1 bg-gray-800 rounded-full h-3 overflow-hidden">
        <div
          className={`h-3 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-gray-300 font-semibold w-6 text-right">{count}</span>
    </div>
  );
}

function DistributionCard({ title, data, labelKey }) {
  if (!data || data.length === 0) return null;
  const maxCount = Math.max(...data.map((d) => d.count));

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
      <h3 className="font-semibold text-white mb-4 text-sm">{title}</h3>
      <div className="space-y-3">
        {data.map((row) => (
          <div key={row[labelKey]} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-200">{row[labelKey]}</span>
              <span className="text-xs text-gray-500">avg score {Math.round(row.avg_score)}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <DistBar label="High" count={row.high_count} total={row.count} color="bg-red-500" />
              <DistBar label="Med" count={row.medium_count} total={row.count} color="bg-amber-500" />
              <DistBar label="Low" count={row.low_count} total={row.count} color="bg-emerald-500" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DistBar({ label, count, total, color }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between mb-0.5">
        <span className="text-xs text-gray-500">{label}</span>
        <span className="text-xs text-gray-400">{count}</span>
      </div>
      <div className="bg-gray-800 rounded-full h-1.5">
        <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function ActionDistribution({ escalations }) {
  if (!escalations || escalations.length === 0) return null;
  const counts = {};
  for (const e of escalations) {
    const action = e.ai_action || 'Follow up';
    counts[action] = (counts[action] || 0) + 1;
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...sorted.map(([, v]) => v));

  const colors = {
    'Unblock': 'bg-red-500',
    'Decision needed': 'bg-amber-500',
    'Respond': 'bg-blue-500',
    'Follow up': 'bg-gray-500',
  };

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
      <h3 className="font-semibold text-white mb-4 text-sm">Required Actions</h3>
      <div className="space-y-2.5">
        {sorted.map(([action, count]) => (
          <Bar
            key={action}
            label={action}
            value={count}
            max={max}
            count={count}
            color={colors[action] || 'bg-gray-500'}
          />
        ))}
      </div>
    </div>
  );
}

function RiskFlagSummary({ escalations }) {
  if (!escalations || escalations.length === 0) return null;
  const counts = { churn: 0, legal: 0, social: 0 };
  for (const e of escalations) {
    for (const flag of (e.ai_risk_flags || [])) {
      if (counts[flag] !== undefined) counts[flag]++;
    }
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (total === 0) return null;

  return (
    <div className="bg-gray-900 rounded-xl border border-red-800/30 p-5">
      <h3 className="font-semibold text-white mb-4 text-sm">⚑ Risk Flags</h3>
      <div className="grid grid-cols-3 gap-4">
        <RiskStat label="Churn Risk" value={counts.churn} color="text-red-400" bg="bg-red-500/10" />
        <RiskStat label="Legal Risk" value={counts.legal} color="text-orange-400" bg="bg-orange-500/10" />
        <RiskStat label="Social Risk" value={counts.social} color="text-pink-400" bg="bg-pink-500/10" />
      </div>
    </div>
  );
}

function RiskStat({ label, value, color, bg }) {
  return (
    <div className={`rounded-lg ${bg} p-3 text-center`}>
      <div className={`text-2xl font-black ${color}`}>{value}</div>
      <div className="text-xs text-gray-400 mt-1">{label}</div>
    </div>
  );
}

export default function InsightsView({ insights, escalations }) {
  if (!insights) return null;

  const total = escalations?.length || 0;
  const highCount = escalations?.filter((e) => e.priority_bucket === 'High').length || 0;
  const medCount = escalations?.filter((e) => e.priority_bucket === 'Medium').length || 0;
  const lowCount = escalations?.filter((e) => e.priority_bucket === 'Low').length || 0;
  const avgScore = total > 0
    ? Math.round(escalations.reduce((sum, e) => sum + e.total_score, 0) / total)
    : 0;

  return (
    <div className="space-y-6">
      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total Escalations" value={total} color="text-white" />
        <StatCard label="High Priority" value={highCount} color="text-red-400" sub={`${total > 0 ? Math.round((highCount / total) * 100) : 0}%`} />
        <StatCard label="Medium Priority" value={medCount} color="text-amber-400" />
        <StatCard label="Avg Score" value={avgScore} color="text-plum-400" sub="/100" />
      </div>

      {/* Risk flags */}
      <RiskFlagSummary escalations={escalations} />

      {/* Actions */}
      <ActionDistribution escalations={escalations} />

      {/* By Channel */}
      <DistributionCard
        title="Score Distribution by Channel"
        data={insights.byChannel}
        labelKey="channel"
      />

      {/* By Tier */}
      <DistributionCard
        title="Score Distribution by Account Tier"
        data={insights.byTier}
        labelKey="account_tier"
      />
    </div>
  );
}

function StatCard({ label, value, color, sub }) {
  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
      <div className={`text-3xl font-black ${color}`}>
        {value}
        {sub && <span className="text-base font-medium text-gray-500">{sub}</span>}
      </div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}
