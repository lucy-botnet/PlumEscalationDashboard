/**
 * Escalation Scoring Engine
 * Total: 100 points across 7 dimensions
 * High ≥ 70 | Medium 45–69 | Low < 45
 */

/**
 * 1. Business Value (0–20)
 *    Enterprise=20, Mid-Market=12, SMB=5 + up to 8pts for revenue signals
 */
function scoreBusinessValue(accountTier, message) {
  const tierMap = {
    enterprise: 20,
    'mid-market': 12,
    midmarket: 12,
    smb: 5,
  };
  const baseScore = tierMap[(accountTier || '').toLowerCase()] ?? 5;

  const revenueSignals = [
    'revenue', 'renewal', 'contract', 'premium', 'payment',
    'invoice', 'budget', 'purchase', 'upgrade', 'downgrade',
    'churn', 'cancel', 'refund',
  ];
  const msgLower = (message || '').toLowerCase();
  let revenueBonus = 0;
  for (const signal of revenueSignals) {
    if (msgLower.includes(signal)) {
      revenueBonus += 2;
      if (revenueBonus >= 8) break;
    }
  }

  return Math.min(20, baseScore + revenueBonus);
}

/**
 * 2. Time & Age (0–20)
 *    Score based on age/sla ratio — ≥3x=20, ≥2x=15, ≥1x=10, ≥0.5x=5, else 0
 */
function scoreTimeAge(createdAt, slaHours) {
  const now = new Date();
  const created = new Date(createdAt);
  const ageHours = (now - created) / (1000 * 60 * 60);
  const sla = slaHours || 24;
  const ratio = ageHours / sla;

  if (ratio >= 3) return 20;
  if (ratio >= 2) return 15;
  if (ratio >= 1) return 10;
  if (ratio >= 0.5) return 5;
  return 0;
}

/**
 * 3. Communication Signals (0–15)
 *    WhatsApp=15, Slack=10, Email=7
 */
function scoreCommSignals(channel) {
  const channelMap = {
    whatsapp: 15,
    slack: 10,
    email: 7,
  };
  return channelMap[(channel || '').toLowerCase()] ?? 7;
}

/**
 * 4. Issue Complexity (0–15)
 *    Keywords in subject+message
 */
function scoreComplexity(subject, message) {
  const text = `${subject} ${message}`.toLowerCase();
  const complexityMap = [
    { keyword: 'escalation', score: 15 },
    { keyword: 'critical', score: 14 },
    { keyword: 'no response', score: 12 },
    { keyword: 'urgent', score: 11 },
    { keyword: 'asap', score: 10 },
    { keyword: 'stuck', score: 8 },
    { keyword: 'delay', score: 6 },
  ];

  let maxScore = 0;
  for (const { keyword, score } of complexityMap) {
    if (text.includes(keyword)) {
      maxScore = Math.max(maxScore, score);
    }
  }
  return maxScore;
}

/**
 * 5. Risk & Consequence (0–15)
 *    public/legal/IRDAI keywords=15, unhappy/escalate=10, urgent=5
 */
function scoreRisk(subject, message) {
  const text = `${subject} ${message}`.toLowerCase();

  const highRisk = ['public', 'legal', 'irdai', 'regulator', 'court', 'media', 'press', 'lawsuit', 'fir', 'complaint'];
  const midRisk = ['unhappy', 'escalate', 'escalating', 'frustrated', 'disappointed', 'unacceptable'];
  const lowRisk = ['urgent', 'important', 'priority', 'asap', 'immediately'];

  for (const kw of highRisk) {
    if (text.includes(kw)) return 15;
  }
  for (const kw of midRisk) {
    if (text.includes(kw)) return 10;
  }
  for (const kw of lowRisk) {
    if (text.includes(kw)) return 5;
  }
  return 0;
}

/**
 * 6. Ownership Status (0–10)
 *    Blocked=10, Open=8, In Progress=4, Closed=0
 */
function scoreOwnership(status) {
  const statusMap = {
    blocked: 10,
    open: 8,
    'in progress': 4,
    'in-progress': 4,
    inprogress: 4,
    closed: 0,
  };
  return statusMap[(status || '').toLowerCase()] ?? 8;
}

/**
 * 7. Historical Context (0–5)
 *    no response pattern=5, escalation/critical=3, else=1
 */
function scoreHistorical(subject, message) {
  const text = `${subject} ${message}`.toLowerCase();
  if (text.includes('no response') || text.includes('not responded') || text.includes('still waiting')) {
    return 5;
  }
  if (text.includes('escalation') || text.includes('critical')) {
    return 3;
  }
  return 1;
}

/**
 * Bucket total score into priority
 */
function getPriorityBucket(totalScore) {
  if (totalScore >= 70) return 'High';
  if (totalScore >= 45) return 'Medium';
  return 'Low';
}

/**
 * Main scoring function — returns all dimension scores + total + bucket
 */
function scoreEscalation(escalation) {
  const {
    channel,
    account_tier,
    sender,
    subject,
    message,
    sla_hours,
    status,
    created_at,
  } = escalation;

  const scoreBusinessVal = scoreBusinessValue(account_tier, message);
  const scoreTimeVal = scoreTimeAge(created_at || new Date().toISOString(), sla_hours);
  const scoreCommVal = scoreCommSignals(channel);
  const scoreComplexVal = scoreComplexity(subject, message);
  const scoreRiskVal = scoreRisk(subject, message);
  const scoreOwnerVal = scoreOwnership(status);
  const scoreHistVal = scoreHistorical(subject, message);

  const total =
    scoreBusinessVal +
    scoreTimeVal +
    scoreCommVal +
    scoreComplexVal +
    scoreRiskVal +
    scoreOwnerVal +
    scoreHistVal;

  return {
    score_business_value: scoreBusinessVal,
    score_time_age: scoreTimeVal,
    score_comm_signals: scoreCommVal,
    score_complexity: scoreComplexVal,
    score_risk: scoreRiskVal,
    score_ownership: scoreOwnerVal,
    score_historical: scoreHistVal,
    total_score: Math.min(100, total),
    priority_bucket: getPriorityBucket(Math.min(100, total)),
  };
}

module.exports = { scoreEscalation, getPriorityBucket };
