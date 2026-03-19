import { getDb } from '../../../lib/db';
import { scoreEscalation } from '../../../lib/scoring';

export default function handler(req, res) {
  const { id } = req.query;

  if (req.method === 'PATCH') {
    try {
      const db = getDb();
      const { status, assigned_to } = req.body || {};

      const existing = db.prepare('SELECT * FROM escalations WHERE id = ?').get(id);
      if (!existing) return res.status(404).json({ error: 'Not found' });

      const newStatus = status || existing.status;
      const newAssigned = assigned_to !== undefined ? assigned_to : existing.assigned_to;

      // Re-score ownership if status changed
      const scores = scoreEscalation({
        ...existing,
        status: newStatus,
      });

      db.prepare(`
        UPDATE escalations
        SET status = @status, assigned_to = @assigned_to,
            score_ownership = @score_ownership,
            total_score = @total_score,
            priority_bucket = @priority_bucket,
            updated_at = datetime('now')
        WHERE id = @id
      `).run({
        status: newStatus,
        assigned_to: newAssigned,
        score_ownership: scores.score_ownership,
        total_score: scores.total_score,
        priority_bucket: scores.priority_bucket,
        id,
      });

      return res.status(200).json({ success: true });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
