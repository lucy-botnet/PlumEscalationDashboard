import { getDb } from '../../lib/db';
import { scoreEscalation } from '../../lib/scoring';
import { processWithClaude } from '../../lib/claude';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
    channel,
    account_name,
    account_tier,
    sender,
    subject,
    message,
    sla_hours = 24,
    status = 'Open',
    assigned_to = null,
  } = req.body || {};

  // Validate required fields
  if (!channel || !account_name || !account_tier || !sender || !subject || !message) {
    return res.status(400).json({
      error: 'Missing required fields: channel, account_name, account_tier, sender, subject, message',
    });
  }

  const validChannels = ['Email', 'Slack', 'WhatsApp'];
  if (!validChannels.includes(channel)) {
    return res.status(400).json({ error: `Invalid channel. Must be one of: ${validChannels.join(', ')}` });
  }

  try {
    const db = getDb();
    const created_at = new Date().toISOString();

    // Score the escalation
    const scores = scoreEscalation({
      channel,
      account_tier,
      sender,
      subject,
      message,
      sla_hours,
      status,
      created_at,
    });

    // Insert into DB (without AI results first for fast response)
    const insert = db.prepare(`
      INSERT INTO escalations (
        channel, account_name, account_tier, sender, subject, message,
        sla_hours, status, assigned_to, created_at, updated_at,
        score_business_value, score_time_age, score_comm_signals,
        score_complexity, score_risk, score_ownership, score_historical,
        total_score, priority_bucket, ai_processed
      ) VALUES (
        @channel, @account_name, @account_tier, @sender, @subject, @message,
        @sla_hours, @status, @assigned_to, @created_at, @updated_at,
        @score_business_value, @score_time_age, @score_comm_signals,
        @score_complexity, @score_risk, @score_ownership, @score_historical,
        @total_score, @priority_bucket, 0
      )
    `);

    const result = insert.run({
      channel,
      account_name,
      account_tier,
      sender,
      subject,
      message,
      sla_hours,
      status,
      assigned_to,
      created_at,
      updated_at: created_at,
      ...scores,
    });

    const escalationId = result.lastInsertRowid;

    // Process with Claude asynchronously (don't await for fast response)
    const escalationForAI = {
      channel, account_name, account_tier, sender, subject, message,
      sla_hours, total_score: scores.total_score, priority_bucket: scores.priority_bucket,
    };

    processWithClaude(escalationForAI)
      .then((aiResult) => {
        try {
          db.prepare(`
            UPDATE escalations
            SET ai_summary = @ai_summary,
                ai_action = @ai_action,
                ai_risk_flags = @ai_risk_flags,
                ai_processed = 1,
                updated_at = datetime('now')
            WHERE id = @id
          `).run({
            ai_summary: aiResult.summary,
            ai_action: aiResult.action,
            ai_risk_flags: JSON.stringify(aiResult.risk_flags),
            id: escalationId,
          });
        } catch (e) {
          console.error('[Ingest] Failed to save AI results:', e.message);
        }
      })
      .catch((e) => console.error('[Ingest] Claude async error:', e.message));

    return res.status(201).json({
      id: escalationId,
      ...scores,
      message: 'Escalation ingested successfully',
    });
  } catch (err) {
    console.error('[Ingest] Error:', err);
    return res.status(500).json({ error: 'Internal server error', details: err.message });
  }
}
