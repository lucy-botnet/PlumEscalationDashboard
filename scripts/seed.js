/**
 * Seed script — loads escalation_dummy_data.xlsx if present,
 * otherwise uses built-in dummy data.
 * Runs only once (idempotent via seed_done table).
 */
const path = require('path');
const fs = require('fs');

// Bootstrap DB path before importing lib/db
process.chdir(path.join(__dirname, '..'));

const { getDb } = require('../lib/db');
const { scoreEscalation } = require('../lib/scoring');

const XLSX_PATH = path.join(__dirname, '..', 'escalation_dummy_data.xlsx');

// Built-in dummy data — reflects real-world insurance escalations
const DUMMY_DATA = [
  {
    channel: 'WhatsApp',
    account_name: 'TechCorp Solutions',
    account_tier: 'Enterprise',
    sender: 'Rajesh Kumar (CFO)',
    subject: 'Critical: Policy renewal blocked — legal team escalating',
    message: 'Our policy renewal has been stuck for 3 weeks. Legal team is now involved and threatening to escalate to IRDAI. We have 500+ employees without coverage. This is completely unacceptable. We are considering cancelling and moving to a competitor. Need CEO-level intervention immediately.',
    sla_hours: 4,
    status: 'Blocked',
    assigned_to: 'Priya Sharma',
    created_at: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Slack',
    account_name: 'FinServe Capital',
    account_tier: 'Enterprise',
    sender: 'Anita Desai (HR Head)',
    subject: 'URGENT: Claim reimbursement pending 45 days — employee threatening social media',
    message: 'One of our senior employees has been waiting 45 days for a Rs 8L claim reimbursement after cardiac surgery. He is now threatening to post on LinkedIn and tag your CEO. This will go public if not resolved by EOD today. We have a 200-person renewal coming up worth Rs 45L.',
    sla_hours: 8,
    status: 'Open',
    assigned_to: 'Vikram Singh',
    created_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Email',
    account_name: 'GlobalTrade Exports',
    account_tier: 'Enterprise',
    sender: 'Suresh Nair (Admin Manager)',
    subject: 'No response from account manager for 2 weeks — escalating to board',
    message: 'I have sent 6 emails and made 4 calls to our AM Meera over the past 2 weeks with no response. Our group health policy documentation is incomplete and we cannot onboard 80 new joiners. Our board is asking questions. I am escalating this to your leadership team. Please assign a new account manager immediately.',
    sla_hours: 24,
    status: 'Open',
    assigned_to: null,
    created_at: new Date(Date.now() - 336 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'WhatsApp',
    account_name: 'Sunrise Pharma',
    account_tier: 'Mid-Market',
    sender: 'Kavita Menon (Finance)',
    subject: 'Invoice dispute — threatening to churn at renewal next month',
    message: 'We received an invoice that is 30% higher than what was agreed in the contract. Our payment is due next week and we will not pay the inflated amount. If this is not corrected, we are cancelling the policy at renewal next month. Please review and send a corrected invoice ASAP or escalate to your finance head.',
    sla_hours: 12,
    status: 'Open',
    assigned_to: 'Priya Sharma',
    created_at: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Email',
    account_name: 'MediCare Hospitals',
    account_tier: 'Enterprise',
    sender: 'Dr. Rajan Pillai (CEO)',
    subject: 'Cashless authorisation denied for emergency surgery — patient at risk',
    message: 'A patient life is at stake. We submitted emergency cashless authorisation 4 hours ago for a critical cardiac surgery and your team has not responded. The patient\'s family is threatening legal action. This is a medical emergency. Your claim team is unreachable. I am sending a formal legal notice if not resolved in 1 hour.',
    sla_hours: 1,
    status: 'Blocked',
    assigned_to: 'Amit Patel',
    created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Slack',
    account_name: 'DataDriven Analytics',
    account_tier: 'Mid-Market',
    sender: 'Pooja Shah (People Ops)',
    subject: 'Policy documents incorrect — employees cannot use insurance',
    message: 'We onboarded 40 new employees last month but their names are wrong on the policy documents. Three employees tried to use their insurance and were turned away. This is creating a terrible employee experience. We need corrected documents urgently — our HR review is on Friday.',
    sla_hours: 24,
    status: 'In Progress',
    assigned_to: 'Meera Iyer',
    created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Email',
    account_name: 'Coastal Logistics',
    account_tier: 'SMB',
    sender: 'Mohan Reddy (Owner)',
    subject: 'Claim rejected without explanation — need review',
    message: 'My employee\'s hospitalisation claim of Rs 1.2L was rejected. I received a one-line rejection email with no explanation. We have been your customer for 4 years. Please have someone call me and explain the rejection. If it is not valid, I will have no choice but to churn.',
    sla_hours: 48,
    status: 'Open',
    assigned_to: 'Vikram Singh',
    created_at: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'WhatsApp',
    account_name: 'NovaTech Startups',
    account_tier: 'Mid-Market',
    sender: 'Arjun Kapoor (COO)',
    subject: 'ASAP: Need endorsement for acquisition — board meeting tomorrow',
    message: 'We are acquiring a company of 150 employees and need to add them to our policy by tomorrow for the board meeting. Our AM is on leave. Please get me an emergency endorsement or a policy extension letter today. This is critical for our due diligence. Revenue at stake: Rs 35L additional premium.',
    sla_hours: 8,
    status: 'Open',
    assigned_to: null,
    created_at: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Email',
    account_name: 'Heritage Hotels Group',
    account_tier: 'Enterprise',
    sender: 'Lalitha Bose (GM Operations)',
    subject: 'Renewal negotiation stuck — competitor offering better terms',
    message: 'Our Rs 1.2 crore annual policy is up for renewal in 3 weeks. I have been trying to negotiate better terms but no one from your leadership team has come back to me. Bajaj Allianz has already sent a competitive proposal. I need a final offer with leadership approval by Friday or we are switching.',
    sla_hours: 72,
    status: 'In Progress',
    assigned_to: 'Priya Sharma',
    created_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Slack',
    account_name: 'BuildRight Construction',
    account_tier: 'SMB',
    sender: 'Ramesh Gupta (HR)',
    subject: 'Employee dependent addition pending for 3 weeks',
    message: 'I submitted forms to add my employee\'s newborn to the policy 3 weeks ago. Still no confirmation. The child needed a doctor visit last week and the claim was rejected saying not enrolled. This is causing real distress to the family. Please prioritize.',
    sla_hours: 48,
    status: 'Open',
    assigned_to: 'Meera Iyer',
    created_at: new Date(Date.now() - 504 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Email',
    account_name: 'ClearSky Aviation',
    account_tier: 'Enterprise',
    sender: 'Deepak Mehta (Legal Head)',
    subject: 'Formal legal notice: Delayed claim settlement — IRDAI complaint filed',
    message: 'This is a formal communication. We have already filed a complaint with IRDAI regarding the 90-day delay in our Rs 15L claim settlement. Our legal team has also sent a formal notice. We expect a written response within 48 hours with a settlement timeline or we will pursue further legal remedies.',
    sla_hours: 48,
    status: 'Blocked',
    assigned_to: 'Amit Patel',
    created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'WhatsApp',
    account_name: 'EduWorld Schools',
    account_tier: 'Mid-Market',
    sender: 'Sunita Verma (Principal)',
    subject: 'Staff renewal confusion — premium increased without notice',
    message: 'Our renewal notice showed a 40% premium increase with no prior warning or explanation. Our budget is fixed. Can you break down what changed? We need a call with your account manager this week to discuss or we will need to explore other options. Please respond urgently.',
    sla_hours: 48,
    status: 'Open',
    assigned_to: 'Vikram Singh',
    created_at: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Slack',
    account_name: 'GreenLeaf Organic',
    account_tier: 'SMB',
    sender: 'Abhishek Rao (Founder)',
    subject: 'First time using insurance — no onboarding support received',
    message: 'We signed up 2 months ago and have not received any onboarding call, documentation guide, or policy explanation. An employee tried to make a claim and had no idea how to proceed. We feel completely abandoned as a new customer. Is there anyone we can speak to?',
    sla_hours: 72,
    status: 'Open',
    assigned_to: null,
    created_at: new Date(Date.now() - 15 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'Email',
    account_name: 'PrecisionTech Manufacturing',
    account_tier: 'Enterprise',
    sender: 'Harish Nanda (CHRO)',
    subject: 'Annual review: Service quality declined — reconsidering partnership',
    message: 'At our 12-month review, we have documented 8 SLA breaches, 3 incorrect policy documents, and 2 claim rejections that were later overturned. Our employees are frustrated. I am presenting this to our board next week and need a formal service recovery plan from your leadership or we will issue a formal notice of intent to terminate.',
    sla_hours: 120,
    status: 'In Progress',
    assigned_to: 'Priya Sharma',
    created_at: new Date(Date.now() - 96 * 60 * 60 * 1000).toISOString(),
  },
  {
    channel: 'WhatsApp',
    account_name: 'SwiftShip Logistics',
    account_tier: 'Mid-Market',
    sender: 'Nikhil Bansal (Operations)',
    subject: 'Urgent: 25 contract workers need immediate coverage — project starts Monday',
    message: 'We have a large government project starting Monday and the client requires all workers to have insurance coverage with certificates. We need 25 workers added TODAY. Our AM is not picking up calls. If this does not happen, we lose the contract worth Rs 50L. Please escalate internally.',
    sla_hours: 4,
    status: 'Open',
    assigned_to: null,
    created_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
  },
];

async function seed() {
  const db = getDb();

  // Check if already seeded
  const seedCheck = db.prepare('SELECT done FROM seed_done WHERE id = 1').get();
  if (seedCheck && seedCheck.done) {
    console.log('[Seed] Already seeded, skipping.');
    return;
  }

  let records = [];

  // Try to load from Excel file
  if (fs.existsSync(XLSX_PATH)) {
    try {
      const XLSX = require('xlsx');
      const workbook = XLSX.readFile(XLSX_PATH);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet);

      records = rows.map((row) => ({
        channel: row.channel || row.Channel || 'Email',
        account_name: row.account_name || row['Account Name'] || row.AccountName || 'Unknown',
        account_tier: row.account_tier || row['Account Tier'] || row.AccountTier || 'SMB',
        sender: row.sender || row.Sender || 'Unknown',
        subject: row.subject || row.Subject || 'No subject',
        message: row.message || row.Message || row.body || row.Body || '',
        sla_hours: parseFloat(row.sla_hours || row['SLA Hours'] || row.SLAHours || 24),
        status: row.status || row.Status || 'Open',
        assigned_to: row.assigned_to || row['Assigned To'] || row.AssignedTo || null,
        created_at: row.created_at || row['Created At'] || new Date().toISOString(),
      }));

      console.log(`[Seed] Loaded ${records.length} records from Excel.`);
    } catch (err) {
      console.warn('[Seed] Failed to parse Excel, using built-in dummy data:', err.message);
      records = DUMMY_DATA;
    }
  } else {
    console.log('[Seed] Excel file not found, using built-in dummy data.');
    records = DUMMY_DATA;
  }

  const insert = db.prepare(`
    INSERT INTO escalations (
      channel, account_name, account_tier, sender, subject, message,
      sla_hours, status, assigned_to, created_at, updated_at,
      score_business_value, score_time_age, score_comm_signals,
      score_complexity, score_risk, score_ownership, score_historical,
      total_score, priority_bucket,
      ai_summary, ai_action, ai_risk_flags, ai_processed
    ) VALUES (
      @channel, @account_name, @account_tier, @sender, @subject, @message,
      @sla_hours, @status, @assigned_to, @created_at, @updated_at,
      @score_business_value, @score_time_age, @score_comm_signals,
      @score_complexity, @score_risk, @score_ownership, @score_historical,
      @total_score, @priority_bucket,
      @ai_summary, @ai_action, @ai_risk_flags, @ai_processed
    )
  `);

  const seedMany = db.transaction((items) => {
    for (const item of items) {
      const scores = scoreEscalation(item);

      // Generate simple AI summary and action without calling API during seed
      const aiSummary = generateFallbackSummary(item, scores);
      const aiAction = generateFallbackAction(scores);
      const aiRiskFlags = generateFallbackRiskFlags(item);

      insert.run({
        ...item,
        updated_at: item.created_at,
        ...scores,
        ai_summary: aiSummary,
        ai_action: aiAction,
        ai_risk_flags: JSON.stringify(aiRiskFlags),
        ai_processed: 1,
      });
    }
  });

  seedMany(records);

  // Mark as seeded
  db.prepare('INSERT OR REPLACE INTO seed_done (id, done) VALUES (1, 1)').run();
  console.log(`[Seed] Seeded ${records.length} escalations successfully.`);
}

function generateFallbackSummary(item, scores) {
  const urgencyWord = scores.priority_bucket === 'High' ? 'critical' : scores.priority_bucket === 'Medium' ? 'active' : 'pending';
  return `${item.account_name} (${item.account_tier}) has raised a ${urgencyWord} escalation via ${item.channel} regarding: ${item.subject.substring(0, 80)}. Immediate review and action is required based on the ${scores.priority_bucket.toLowerCase()} priority score of ${scores.total_score}/100.`;
}

function generateFallbackAction(scores) {
  if (scores.score_ownership === 10) return 'Unblock'; // Blocked status
  if (scores.total_score >= 70) return 'Decision needed';
  if (scores.total_score >= 45) return 'Respond';
  return 'Follow up';
}

function generateFallbackRiskFlags(item) {
  const text = `${item.subject} ${item.message}`.toLowerCase();
  const flags = [];
  if (text.includes('cancel') || text.includes('churn') || text.includes('competitor') || text.includes('switching')) flags.push('churn');
  if (text.includes('legal') || text.includes('irdai') || text.includes('court') || text.includes('notice')) flags.push('legal');
  if (text.includes('linkedin') || text.includes('social media') || text.includes('media') || text.includes('public')) flags.push('social');
  return flags;
}

seed().catch((err) => {
  console.error('[Seed] Fatal error:', err);
  process.exit(1);
});
