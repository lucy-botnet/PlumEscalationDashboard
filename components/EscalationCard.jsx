import { useState } from 'react';

const ACTION_COLORS = {
  'Unblock': 'bg-red-500/20 text-red-300 border-red-500/40',
  'Decision needed': 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'Respond': 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  'Follow up': 'bg-gray-500/20 text-gray-300 border-gray-500/40',
};

const CHANNEL_ICONS = {
  WhatsApp: { icon: '💬', color: 'bg-green-500/20 text-green-300' },
  Slack: { icon: '#', color: 'bg-purple-500/20 text-purple-300' },
  Email: { icon: '✉', color: 'bg-blue-500/20 text-blue-300' },
};

const TIER_COLORS = {
  Enterprise: 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30',
  'Mid-Market': 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  SMB: 'bg-gray-500/20 text-gray-300 border border-gray-500/30',
};

const RISK_COLORS = {
  churn: 'bg-red-500/20 text-red-300',
  legal: 'bg-orange-500/20 text-orange-300',
  social: 'bg-pink-500/20 text-pink-300',
};

function ScoreRing({ score, bucket }) {
  const size = 56;
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(score / 100, 1);
  const strokeDashoffset = circumference * (1 - pct);

  const ringColor =
    bucket === 'High' ? '#f87171' : bucket === 'Medium' ? '#fbbf24' : '#34d399';

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#1f2937" strokeWidth="4" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-base font-black leading-none" style={{ color: ringColor }}>
          {score}
        </span>
      </div>
    </div>
  );
}

function ScoreBreakdown({ e }) {
  const dims = [
    { label: 'Business Value', value: e.score_business_value, max: 20 },
    { label: 'Time & Age', value: e.score_time_age, max: 20 },
    { label: 'Comm Signals', value: e.score_comm_signals, max: 15 },
    { label: 'Complexity', value: e.score_complexity, max: 15 },
    { label: 'Risk', value: e.score_risk, max: 15 },
    { label: 'Ownership', value: e.score_ownership, max: 10 },
    { label: 'Historical', value: e.score_historical, max: 5 },
  ];

  return (
    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
      {dims.map(({ label, value, max }) => (
        <div key={label} className="flex items-center gap-2">
          <span className="text-xs text-gray-500 w-24 flex-shrink-0">{label}</span>
          <div className="flex-1 bg-gray-800 rounded-full h-1.5">
            <div
              className="h-1.5 rounded-full bg-plum-500 transition-all duration-500"
              style={{ width: `${(value / max) * 100}%` }}
            />
          </div>
          <span className="text-xs text-gray-400 w-8 text-right">
            {value}/{max}
          </span>
        </div>
      ))}
    </div>
  );
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return `${Math.floor(diff / 60000)}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function EscalationCard({ escalation: e, rank, onUpdate }) {
  const [expanded, setExpanded] = useState(false);
  const [updating, setUpdating] = useState(false);

  const isBlocked = e.status === 'Blocked';
  const isHigh = e.priority_bucket === 'High';

  const channelMeta = CHANNEL_ICONS[e.channel] || CHANNEL_ICONS.Email;
  const actionStyle = ACTION_COLORS[e.ai_action] || ACTION_COLORS['Follow up'];

  async function updateStatus(newStatus) {
    setUpdating(true);
    try {
      await fetch(`/api/escalations/${e.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      onUpdate?.();
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div
      className={`relative bg-gray-900 rounded-xl border transition-all duration-200 hover:shadow-xl hover:shadow-black/40 ${
        isBlocked && isHigh
          ? 'border-red-700 border-l-4 border-l-red-500'
          : isHigh
          ? 'border-amber-700/50'
          : 'border-gray-800'
      }`}
    >
      {/* Rank badge */}
      <div className="absolute -top-2.5 -left-2.5 w-6 h-6 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center">
        <span className="text-xs font-bold text-gray-400">{rank}</span>
      </div>

      <div className="p-4">
        {/* Header row */}
        <div className="flex items-start gap-3">
          <ScoreRing score={e.total_score} bucket={e.priority_bucket} />

          <div className="flex-1 min-w-0">
            {/* Account + badges */}
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-bold text-white text-sm truncate">{e.account_name}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TIER_COLORS[e.account_tier] || TIER_COLORS.SMB}`}>
                {e.account_tier}
              </span>
              {isBlocked && (
                <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-red-500/30 text-red-300 border border-red-500/40 animate-pulse">
                  BLOCKED
                </span>
              )}
            </div>

            {/* Subject */}
            <p className="text-sm text-gray-300 truncate">{e.subject}</p>

            {/* Meta row */}
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              {/* Channel */}
              <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${channelMeta.color}`}>
                {channelMeta.icon} {e.channel}
              </span>
              {/* Action label */}
              <span className={`text-xs px-2 py-0.5 rounded border font-semibold ${actionStyle}`}>
                {e.ai_action || 'Follow up'}
              </span>
              {/* Risk flags */}
              {(e.ai_risk_flags || []).map((flag) => (
                <span key={flag} className={`text-xs px-1.5 py-0.5 rounded font-medium uppercase ${RISK_COLORS[flag] || 'bg-gray-600/30 text-gray-400'}`}>
                  ⚑ {flag}
                </span>
              ))}
              {/* Time */}
              <span className="text-xs text-gray-500 ml-auto">{timeAgo(e.created_at)}</span>
            </div>
          </div>

          {/* Expand toggle */}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex-shrink-0 text-gray-500 hover:text-gray-300 transition-colors p-1 rounded"
            title={expanded ? 'Collapse' : 'Expand'}
          >
            <svg
              className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {/* AI Summary */}
        {e.ai_summary && (
          <p className="mt-2 text-xs text-gray-400 leading-relaxed border-l-2 border-plum-500/40 pl-3">
            {e.ai_summary}
          </p>
        )}

        {/* Expanded details */}
        {expanded && (
          <div className="mt-4 border-t border-gray-800 pt-4 space-y-4">
            {/* Full message */}
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Message</p>
              <p className="text-sm text-gray-300 leading-relaxed">{e.message}</p>
            </div>

            {/* Score breakdown */}
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Score Breakdown</p>
              <ScoreBreakdown e={e} />
            </div>

            {/* Assignment & Actions */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="text-xs text-gray-500">Assigned to</p>
                <p className="text-sm text-gray-300">{e.assigned_to || <span className="text-red-400">Unassigned</span>}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Sender</p>
                <p className="text-sm text-gray-300">{e.sender}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">SLA</p>
                <p className="text-sm text-gray-300">{e.sla_hours}h</p>
              </div>
              <div className="flex gap-2">
                {e.status !== 'Blocked' && (
                  <button
                    onClick={() => updateStatus('Blocked')}
                    disabled={updating}
                    className="text-xs px-3 py-1.5 rounded bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                  >
                    Mark Blocked
                  </button>
                )}
                {e.status !== 'Closed' && (
                  <button
                    onClick={() => updateStatus('Closed')}
                    disabled={updating}
                    className="text-xs px-3 py-1.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                  >
                    Close
                  </button>
                )}
                {e.status !== 'In Progress' && e.status !== 'Closed' && (
                  <button
                    onClick={() => updateStatus('In Progress')}
                    disabled={updating}
                    className="text-xs px-3 py-1.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 hover:bg-blue-500/30 transition-colors disabled:opacity-50"
                  >
                    In Progress
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
