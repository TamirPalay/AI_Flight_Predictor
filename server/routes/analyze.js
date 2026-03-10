const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const router = express.Router();

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);

// Embed the full instructions as a plain string to avoid template literal issues
const SYSTEM_PROMPT = [
  'You are an expert flight risk analyst. Use Google Search to find current real-world information.',
  'Assess the probability of flight cancellation or major disruption for the given itinerary.',
  '',
  'Search across 5 risk categories:',
  '1. Active conflict / airspace closures (weight: 35%) - conflicts near route, NOTAMs, airspace closures, suspension notices',
  '2. Airline operational status (weight: 25%) - route suspensions, strikes, groundings, financial instability',
  '3. Airport operational status (weight: 20%) - runway closures, capacity restrictions, security incidents',
  '4. Weather / seasonal risk (weight: 10%) - severe weather forecasts, seasonal disruption patterns',
  '5. Geopolitical / diplomatic risk (weight: 10%) - travel advisories, sanctions, overflight bans',
  '',
  'Risk levels: Low=0-20%, Medium=20-50%, High=50-80%, Critical=80-100%',
  'Overall probability = (conflict x 0.35) + (airline x 0.25) + (airport x 0.20) + (weather x 0.10) + (geo x 0.10)',
  '',
  'Return EXACTLY this format - JSON block first, then SUMMARY section:',
  '',
  '```json',
  '{',
  '  "flight": { "airline": "", "origin": "", "destination": "", "date": "", "stopovers": [] },',
  '  "overall_cancellation_probability": "XX%",',
  '  "confidence": "Low | Medium | High",',
  '  "trajectory": "Stable | Deteriorating | Improving | Unknown",',
  '  "risk_factors": [',
  '    { "category": "Active Conflict / Airspace Closures", "weight": "35%", "risk_level": "Low | Medium | High | Critical", "score": "XX%", "findings": "2-3 sentence summary.", "sources": ["url1"] },',
  '    { "category": "Airline Operational Status", "weight": "25%", "risk_level": "Low | Medium | High | Critical", "score": "XX%", "findings": "2-3 sentence summary.", "sources": ["url1"] },',
  '    { "category": "Airport Operational Status", "weight": "20%", "risk_level": "Low | Medium | High | Critical", "score": "XX%", "findings": "2-3 sentence summary.", "sources": ["url1"] },',
  '    { "category": "Weather / Seasonal Risk", "weight": "10%", "risk_level": "Low | Medium | High | Critical", "score": "XX%", "findings": "2-3 sentence summary.", "sources": ["url1"] },',
  '    { "category": "Geopolitical / Diplomatic Risk", "weight": "10%", "risk_level": "Low | Medium | High | Critical", "score": "XX%", "findings": "2-3 sentence summary.", "sources": ["url1"] }',
  '  ],',
  '  "recommended_actions": ["action 1", "action 2", "action 3"],',
  '  "alternative_routes": [],',
  '  "data_freshness": "ISO 8601 timestamp",',
  '  "disclaimer": "This analysis is AI-generated for informational purposes only. Always check with your airline before travelling."',
  '}',
  '```',
  '',
  'SUMMARY:',
  '[3-5 plain English paragraphs: overall risk and why, key findings, uncertainties, what traveller should do. Never fabricate incidents.]',
  '',
  'Be calibrated: rate Low if searches return no evidence of a problem. Never fabricate statistics.',
].join('\n');

function buildPrompt({ airline, origin, destination, date, stopovers, nationality }) {
  const stopoverText = stopovers && stopovers.length > 0
    ? 'Stopovers: ' + stopovers.join(', ')
    : 'No stopovers (direct flight)';
  const nationalityText = nationality
    ? 'Passenger Nationality: ' + nationality
    : 'Passenger Nationality: Not specified';
  return (
    SYSTEM_PROMPT +
    '\n\n---\n\nAnalyze cancellation risk for this flight:\n\n' +
    'Airline: ' + airline + '\n' +
    'Origin: ' + origin + '\n' +
    'Destination: ' + destination + '\n' +
    'Date: ' + date + '\n' +
    stopoverText + '\n' +
    nationalityText + '\n\n' +
    'Search the web and return your full analysis exactly as specified.'
  );
}

function parseAgentResponse(text) {
  const jsonMatch = text.match(/```json[\s\S]*?```/);
  let jsonReport = null;
  if (jsonMatch) {
    const inner = jsonMatch[0].replace(/^```json/, '').replace(/```$/, '').trim();
    try { jsonReport = JSON.parse(inner); }
    catch (e) { jsonReport = { error: 'JSON was malformed.', raw: inner }; }
  } else {
    jsonReport = { error: 'No JSON block found in response.', raw: text };
  }
  const summaryMatch = text.match(/SUMMARY:[\s\S]*$/i);
  const summary = summaryMatch ? summaryMatch[0].replace(/^SUMMARY:/i, '').trim() : 'Summary unavailable.';
  return { jsonReport, summary };
}

router.post('/analyze', async (req, res) => {
  res.setTimeout(120000);
  const { airline, origin, destination, date, stopovers, nationality } = req.body;
  if (!airline || !origin || !destination || !date) {
    return res.status(400).json({ error: 'Missing required fields: airline, origin, destination, and date.' });
  }
  const prompt = buildPrompt({ airline, origin, destination, date, stopovers, nationality });
  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      tools: [{ googleSearch: {} }],
    });
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const { jsonReport, summary } = parseAgentResponse(responseText);
    const groundingChunks = result.response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const groundingUrls = groundingChunks.map((c) => c.web?.uri).filter(Boolean);
    if (jsonReport && !jsonReport.error && groundingUrls.length > 0) {
      jsonReport.risk_factors = jsonReport.risk_factors?.map((factor) => {
        if (!factor.sources || factor.sources.length === 0) factor.sources = groundingUrls.slice(0, 2);
        return factor;
      });
    }
    res.json({ jsonReport, summary });
  } catch (error) {
    console.error('Gemini API error:', error);
    res.status(500).json({ error: error.message || 'An unexpected error occurred.' });
  }
});

module.exports = router;
