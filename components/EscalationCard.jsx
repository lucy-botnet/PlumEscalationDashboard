import { useState } from 'react';

const ACTION_META = {
  'Unblock':        { color: 'bg-red-500/20 text-red-300 border-red-500/40',    dot: 'bg-red-400' },
  'Decision needed':{ color: 'bg-amber-500/20 text-amber-300 border-amber-500/40', dot: 'bg-amber-400' },
  'Respond':        { color: 'bg-blue-500/20 text-blue-300 border-blue-500/40',  dot: 'bg-blue-400' },
  'Follow up':      { color: 'bg-gray-600/20 text-gray-400 border-gray-600/40', dot: 'bg-gray-500' },
};

const CHANNEL_META = {
  WhatsApp: { label: 'WhatsApp', color: 'text-green-400', bg: 'bg-green-500/10' },
  Slack:    { label: 'Slack',    color: 'text-purple-400', bg: 'bg-purple-500/10' },
  Email:    { label: 'Email',    color: 'text-blue-400',   bg: 'bg-blue-500/10' },
};

const TIER_META = {
  Enterprise:  { color: 'text-yellow-300', bg: 'bg-yellow-500/10 border-yellow-500/20' },
  'Mid-Market':{ color: 'text-sky-300',    bg: 'bg-sky-500/10 border-sky-500/20' },
  SMB:         { color: 'text-gray-300',   bg: 'bg-gray-600/20 border-gray-600/30' },
};

const STATUS_META = {
  Blocked:     { color: 'text-red-300',     bg: 'bg-red-500/15 border-red-500/30' },
  Open:        { color: 'text-blue-300',    bg: 'bg-blue-500/15 border-blue-500/30' },
  'In Progress':{ color: 'text-amber-300',  bg: 'bg-amber-500/15 border-amber-500/30' },
  Closed:      { color: 'text-emerald-300', bg: 'bg-emerald-500/15 border-emerald-500/30' },
};

const RISK_META = {
  churn:  { label: 'Churn',  bg: 'bg-red-500/15 text-red-300 border-red-500/25' },
  legal:  { label: 'Legal',  bg: 'bg-orange-500/15 text-orange-300 border-orange-500/25' },
  social: { label: 'Social', bg: 'bg-pink-500/15 text-pink-300 border-pink-500/25' },
};

const PRIORITY_ACCENT = {
  High:   'border-l-red-500',
  Medium: 'border-l-amber-500',
  Low:    'border-l-emerald-600',
};

function ScoreRing({ score, bucket }) {
  const size = 52;
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(score / 100, 1);
  const strokeDashoffset = circumference * (1 - pct);
  const ringColor = bucket === 'High' ? '#f87171' : bucket === 'Medium' ? '#fbbf24' : '#34d399';

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="#1f2937" strokeWidth="3.5" />
        <circle
          cx={size/2} cy={size/2} r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="3.5"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-black leading-none" style={{ color: ringColor }}>{score}</span>
      </div>
    </div>
  );
}

function ScoreBreakdown({ e }) {
  const dims = [
    { label: 'Business Value', value: e.score_business_value, max: 20, color: 'bg-plum-500' },
    { label: 'Time & Age',     value: e.score_time_age,       max: 20, color: 'bg-plum-500' },
    { label: 'Comm Signals',   value: e.score_comm_signals,   max: 15, color: 'bg-blue-500' },
    { label: 'Complexity',     value: e.score_complexity,     max: 15, color: 'bg-amber-500' },
    { label: 'Risk',           value: e.score_risk,           max: 15, color: 'bg-red-500' },
    { label: 'Ownership',      value: e.score_ownership,      max: 10, color: 'bg-orange-500' },
    { label: 'Historical',     value: e.score_historical,     max: 5,  color: 'bg-gray-400' },
  ];

  return (
    <div className="space-y-2">
      {dims.map(({ label, value, max, color }) => (
        <div key={label} className="flex items-center gap-3">
          <span className="text-xs text-gray-500 w-28 flex-shrink-0">{label}</span>
          <div className="flex-1 bg-gray-800 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full ${color} transition-all duration-500`}
              style={{ width: `${(value / max) * 100}%` }}
            />
          </div>
          <span className="text-xs text-gray-400 w-10 text-right tabular-nums">{value}/{max}</span>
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
  const tierMeta   = TIER_META[e.account_tier]   || TIER_META.SMB;
  const channelMeta= CHANNEL_META[e.channel]     || CHANNEL_META.Email;
  const actionMeta = ACTION_META[e.ai_action]    || ACTION_META['Follow up'];
  const statusMeta = STATUS_META[e.status]       || STATUS_META.Open;
  const accentClass= PRIORITY_ACCENT[e.priority_bucket] || PRIORITY_ACCENT.Low;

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
    <div className={`relative bg-gray-900 rounded-xl border border-gray-800 border-l-4 ${accentClass} transition-all duration-200 hover:border-gray-700 hover:shadow-2xl hover:shadow-black/50 overflow-hidden`}>
      {/* Rank badge */}
      <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center z-10">
        <span className="text-[10px] font-bold text-gray-400">{rank}</span>
      </div>

      <div className="p-4 pr-9">
        {/* Top row: score + account info */}
        <div className="flex items-start gap-3">
          <ScoreRing score={e.total_score} bucket={e.priority_bucket} />

          <div className="flex-1 min-w-0">
            {/* Account name + tier + blocked */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-black text-white text-[15px] leading-tight truncate">
                {e.account_name}
              </span>
              <span className={`text-[11px] px-1.5 py-0.5 rounded border font-semibold ${tierMeta.bg} ${tierMeta.color}`}>
                {e.account_tier}
              </span>
              {isBlocked && (
                <span className="text-[11px] px-2 py-0.5 rounded-full font-black bg-red-500/25 text-red-300 border border-red-500/40 animate-pulse tracking-wide">
                  BLOCKED
                </span>
              )}
            </div>

            {/* Subject */}
            <p className="text-sm text-gray-300 mt-0.5 leading-snug line-clamp-1">{e.subject}</p>

            {/* Meta row: channel · action · status · time */}
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className={`text-[11px] px-2 py-0.5 rounded font-medium ${channelMeta.bg} ${channelMeta.color}`}>
                {channelMeta.label}
              </span>
              <span className={`text-[11px] px-2 py-0.5 rounded border font-semibold ${actionMeta.color}`}>
                <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${actionMeta.dot}`} />
                {e.ai_action || 'Follow up'}
              </span>
              <span className={`text-[11px] px-2 py-0.5 rounded border font-medium ${statusMeta.bg} ${statusMeta.color}`}>
                {e.status}
              </span>
              {(e.ai_risk_flags || []).map((flag) => {
                const rf = RISK_META[flag];
                return rf ? (
                  <span key={flag} className={`text-[11px] px-1.5 py-0.5 rounded border font-medium ${rf.bg}`}>
                    ⚑ {rf.label}
                  </span>
                ) : null;
              })}
              <span className="text-[11px] text-gray-500 ml-auto">{timeAgo(e.created_at)}</span>
            </div>
          </div>
        </div>

        {/* AI Summary */}
        {e.ai_summary && (
          <div className="mt-3 pl-3 border-l-2 border-plum-600/50">
            <p className="text-xs text-gray-400 leading-relaxed">{e.ai_summary}</p>
          </div>
        )}

        {/* Assigned to (inline, compact) */}
        <div className="mt-2.5 flex items-center gap-4 text-xs text-gray-500">
          <span>
            AM:{' '}
            <span className={e.assigned_to ? 'text-gray-300' : 'text-red-400 font-semibold'}>
              {e.assigned_to || 'Unassigned'}
            </span>
          </span>
          <span>SLA: <span className="text-gray-300">{e.sla_hours}h</span></span>
          <span>From: <span className="text-gray-300">{e.sender}</span></span>
        </div>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 flex items-center gap-1 text-xs text-gray-500 hover:text-plum-400 transition-colors"
        >
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
          {expanded ? 'Collapse' : 'Details & Actions'}
        </button>

        {/* Expanded view */}
        {expanded && (
          <div className="mt-3 pt-3 border-t border-gray-800/80 space-y-4">
            {/* Full message */}
            <div className="bg-gray-800/50 rounded-lg p-3">
              <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-1.5 font-semibold">Original Message</p>
              <p className="text-sm text-gray-300 leading-relaxed">{e.message}</p>
            </div>

            {/* Score breakdown */}
            <div>
              <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-2 font-semibold">Score Breakdown · {e.total_score}/100</p>
              <ScoreBreakdown e={e} />
            </div>

            {/* Status actions */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-gray-500 mr-1">Update status:</span>
              {e.status !== 'Blocked' && (
                <button
                  onClick={() => updateStatus('Blocked')}
                  disabled={updating}
                  className="text-xs px-3 py-1.5 rounded-lg bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25 transition-colors disabled:opacity-40 font-medium"
                >
                  Mark Blocked
                </button>
              )}
              {e.status !== 'In Progress' && e.status !== 'Closed' && (
                <button
                  onClick={() => updateStatus('In Progress')}
                  disabled={updating}
                  className="text-xs px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-colors disabled:opacity-40 font-medium"
                >
                  In Progress
                </button>
              )}
              {e.status !== 'Closed' && (
                <button
                  onClick={() => updateStatus('Closed')}
                  disabled={updating}
                  className="text-xs px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors disabled:opacity-40 font-medium"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
