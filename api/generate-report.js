// api/generate-report.js — daily/weekly report (web 1.5.0: AI router)
import { aiChat, aiErrorResponse } from './_lib/ai.js';
let dailyCount = 0;
let dailyReset = Date.now();

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const now = Date.now();
  if (now - dailyReset > 86400000) { dailyCount = 0; dailyReset = now; }
  if (dailyCount >= 500) return res.status(429).json({ error: 'Daily limit reached. Try tomorrow.' });
  dailyCount++;

  try {
    const { type, userData } = req.body;
    if (!type || !userData) return res.status(400).json({ error: 'Missing data' });

    const isWeekly = type === 'weekly';
    const userSummary = `Goal: ${userData.goal || 'general fitness'}
Level: ${userData.level || 'beginner'}
Current streak: ${userData.streak || 0} days
Total XP: ${userData.xp || 0}
Today's steps: ${(userData.steps || 0).toLocaleString()}
Today's running: ${userData.runKm || 0} km
Last sleep: ${userData.sleepHours || 0} hours
Today's calories eaten: ${userData.caloriesEaten || 0} kcal
Total workouts completed: ${userData.workoutsCompleted || 0}
Recent foods: ${(userData.recentFoods || []).join(', ') || 'none logged'}
Recent activities: ${(userData.recentActivities || []).join(', ') || 'none'}
Resting heart rate: ${userData.heartRateResting || 'not logged'}
Max heart rate: ${userData.heartRateMax || 'not logged'}
Body measurements: ${JSON.stringify(userData.measurements || {})}`;

    const prompt = isWeekly
      ? `You are a fitness AI coach. Analyze this user's WEEKLY fitness data and generate a comprehensive weekly progress report. Be specific, data-driven, and encouraging.

${userSummary}

Return ONLY a valid JSON object (no markdown, no backticks) with these exact keys:
{
  "summary": "2-3 sentence overview of their week",
  "wins": "3-4 specific achievements as bullet points (use • bullets)",
  "trends": "Patterns observed in their data (3-4 bullets with •)",
  "nextWeek": "Specific, actionable focus areas for next week (3-4 bullets with •)"
}

Be specific. Reference actual numbers. Mention Indian foods if recent foods are Indian. Keep total under 250 words.`
      : `You are a fitness AI coach. Analyze this user's TODAY fitness data and generate a personalized daily report. Be specific, data-driven, and encouraging.

${userSummary}

Return ONLY a valid JSON object (no markdown, no backticks) with these exact keys:
{
  "summary": "2-3 sentence summary of their day",
  "wins": "What they did well today (2-3 bullets with • prefix)",
  "improvements": "Specific areas to improve (2-3 bullets with • prefix)",
  "tomorrow": "Concrete plan for tomorrow (3-4 actionable bullets with • prefix)"
}

Reference their actual numbers. Keep total under 200 words.`;

    const out = await aiChat(req, Object.assign({
        messages: [
          { role: 'system', content: 'You are a fitness AI coach. Always return valid JSON when requested.' },
          { role: 'user', content: prompt }
        ],
        maxTokens: 600,
        temperature: 0.5
      }, { json: true, privacy: 'personal', vision: false }));
    const report = out.data || {};

    return res.status(200).json({ report });
  } catch (error) {
    if (error && error.code === 'AI_UNAVAILABLE') return aiErrorResponse(res, error);
    console.error('Report error:', error);
    return res.status(500).json({ error: 'Failed to generate report' });
  }
}
