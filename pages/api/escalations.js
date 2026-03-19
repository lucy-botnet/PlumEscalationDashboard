import { getDb } from '../../lib/db';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const db = getDb();

    // Top escalations ranked by score
    const escalations = db.prepare(`
      SELECT * FROM escalations
      ORDER BY total_score DESC, created_at ASC
    `).all();

    // Parse ai_risk_flags JSON
    const parsed = escalations.map((e) => ({
      ...e,
      ai_risk_flags: e.ai_risk_flags ? JSON.parse(e.ai_risk_flags) : [],
    }));

    // Ownership stats per assignee
    const ownershipRaw = db.prepare(`
      SELECT
        assigned_to,
        COUNT(*) as total,
        SUM(CASE WHEN priority_bucket = 'High' THEN 1 ELSE 0 END) as high_count,
        SUM(CASE WHEN priority_bucket = 'Medium' THEN 1 ELSE 0 END) as medium_count,
        SUM(CASE WHEN priority_bucket = 'Low' THEN 1 ELSE 0 END) as low_count,
        SUM(CASE WHEN status = 'Blocked' THEN 1 ELSE 0 END) as blocked_count,
        SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END) as open_count
      FROM escalations
      GROUP BY assigned_to
      ORDER BY total DESC
    `).all();

    // Score distribution by channel
    const byChannel = db.prepare(`
      SELECT
        channel,
        COUNT(*) as count,
        AVG(total_score) as avg_score,
        SUM(CASE WHEN priority_bucket = 'High' THEN 1 ELSE 0 END) as high_count,
        SUM(CASE WHEN priority_bucket = 'Medium' THEN 1 ELSE 0 END) as medium_count,
        SUM(CASE WHEN priority_bucket = 'Low' THEN 1 ELSE 0 END) as low_count
      FROM escalations
      GROUP BY channel
    `).all();

    // Score distribution by tier
    const byTier = db.prepare(`
      SELECT
        account_tier,
        COUNT(*) as count,
        AVG(total_score) as avg_score,
        SUM(CASE WHEN priority_bucket = 'High' THEN 1 ELSE 0 END) as high_count,
        SUM(CASE WHEN priority_bucket = 'Medium' THEN 1 ELSE 0 END) as medium_count,
        SUM(CASE WHEN priority_bucket = 'Low' THEN 1 ELSE 0 END) as low_count
      FROM escalations
      GROUP BY account_tier
      ORDER BY avg_score DESC
    `).all();

    // Health summary
    const health = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN priority_bucket = 'High' THEN 1 ELSE 0 END) as high_total,
        SUM(CASE WHEN priority_bucket = 'Medium' THEN 1 ELSE 0 END) as medium_total,
        SUM(CASE WHEN priority_bucket = 'Low' THEN 1 ELSE 0 END) as low_total,
        SUM(CASE WHEN status = 'Blocked' THEN 1 ELSE 0 END) as blocked_total,
        SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END) as open_total,
        SUM(CASE WHEN ai_processed = 0 THEN 1 ELSE 0 END) as pending_ai
      FROM escalations
    `).get();

    return res.status(200).json({
      escalations: parsed,
      top8: parsed.slice(0, 8),
      ownership: ownershipRaw,
      insights: { byChannel, byTier },
      health,
    });
  } catch (err) {
    console.error('[Escalations] Error:', err);
    return res.status(500).json({ error: 'Internal server error', details: err.message });
  }
}
