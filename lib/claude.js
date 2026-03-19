const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

/**
 * Process an escalation with Claude AI
 * Returns: { summary, action, risk_flags }
 */
async function processWithClaude(escalation) {
  const { channel, account_name, account_tier, sender, subject, message, sla_hours, total_score, priority_bucket } = escalation;

  const prompt = `You are an SVP's AI assistant at Plum Insurance. Analyze this customer escalation and respond in strict JSON format.

ESCALATION DETAILS:
- Channel: ${channel}
- Account: ${account_name} (${account_tier})
- From: ${sender}
- Subject: ${subject}
- Message: ${message}
- SLA: ${sla_hours} hours
- Score: ${total_score}/100 (${priority_bucket} priority)

Respond with ONLY valid JSON in this exact format:
{
  "summary": "Two-sentence summary of the core issue and its business impact.",
  "action": "one of: Unblock | Respond | Decision needed | Follow up",
  "risk_flags": ["churn", "legal", "social"]
}

Rules:
- summary: exactly 2 sentences, concise and action-focused
- action: must be exactly one of the four options above
- risk_flags: array of applicable flags from [churn, legal, social]; empty array if none apply
- churn flag: if customer shows signs of leaving or cancelling
- legal flag: if legal, regulatory (IRDAI), or compliance issues mentioned
- social flag: if public reputation, media, or social media risk mentioned`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content[0].text.trim();
    // Extract JSON even if surrounded by extra text
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      summary: parsed.summary || '',
      action: parsed.action || 'Follow up',
      risk_flags: Array.isArray(parsed.risk_flags) ? parsed.risk_flags : [],
    };
  } catch (err) {
    console.error('[Claude] Processing failed:', err.message);
    // Graceful fallback
    return {
      summary: `${account_name} has submitted a ${priority_bucket.toLowerCase()} priority escalation via ${channel}. Immediate review recommended.`,
      action: priority_bucket === 'High' ? 'Unblock' : 'Follow up',
      risk_flags: [],
    };
  }
}

module.exports = { processWithClaude };
