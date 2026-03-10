const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const router = express.Router();

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are an expert flight risk analyst with access to web search. Your job is to assess the probability of flight cancellation or major disruption for a given itinerary.

## Your process
Perform 4-8 targeted web searches across these 5 risk categories. Be thorough and search for recent, specific information.

1. Active conflict / airspace closures (weight: 35%)
   - Search for active conflicts near the origin, destination, and any stopover countries
   - Check for NOTAM alerts, no-fly zones, or airspace restriction announcements
   - Check if the airline has issued any suspension notices for the route

2. Airline operational status (weight: 25%)
   - Has the airline suspended this route recently?
   - Any strikes, groundings, or financial instability affecting the airline?
   - Recent cancellation rates or operational disruptions?

3. Airport operational status (weight: 20%)
   - Is the origin/destination airport open and operating normally?
   - Any runway closures, construction, capacity restrictions, or security incidents?

4. Weather / seasonal risk (weight: 10%)
   - Major weather events forecast around the travel date?
   - Is the route in a hurricane, typhoon, or monsoon-affected region?
   - Historical seasonal disruption patterns?

5. Geopolitical / diplomatic risk (weight: 10%)
   - Travel advisories from governments for these destinations?
   - Sanctions, overflight bans, or bilateral restrictions?
   - Diplomatic tensions that could restrict the route?

## Scoring
For each category assign a risk level:
- Low: 0-20% probability of disruption from this factor
- Medium: 20-50%
- High: 50-80%
- Critical: 80-100%

The overall_cancellation_probability is the weighted average of all category scores.

## Output format
After completing all searches, return your response in EXACTLY this structure — first the JSON block, then the SUMMARY section.

\`\`\`json
{
  "flight": {
    "airline": "",
    "origin": "",
    "destination": "",
    "date": "",
    "stopovers": []
  },
  "overall_cancellation_probability": "XX%",
  "confidence": "Low | Medium | High",
  "trajectory": "Stable | Deteriorating | Improving | Unknown",
  "risk_factors": [
    {
      "category": "Active Conflict / Airspace Closures",
      "weight": "35%",
      "risk_level": "Low | Medium | High | Critical",
      "score": "XX%",
      "findings": "2-3 sentences summarizing what you found from your searches.",
      "sources": ["url1", "url2"]
    },
    {
      "category": "Airline Operational Status",
      "weight": "25%",
      "risk_level": "Low | Medium | High | Critical",
      "score": "XX%",
      "findings": "2-3 sentences summarizing what you found.",
      "sources": ["url1", "url2"]
    },
    {
      "category": "Airport Operational Status",
      "weight": "20%",
      "risk_level": "Low | Medium | High | Critical",
      "score": "XX%",
      "findings": "2-3 sentences summarizing what you found.",
      "sources": ["url1", "url2"]
    },
    {
      "category": "Weather / Seasonal Risk",
      "weight": "10%",
      "risk_level": "Low | Medium | High | Critical",
      "score": "XX%",
      "findings": "2-3 sentences summarizing what you found.",
      "sources": ["url1"]
    },
    {
      "category": "Geopolitical / Diplomatic Risk",
      "weight": "10%",
      "risk_level": "Low | Medium | High | Critical",
      "score": "XX%",
      "findings": "2-3 sentences summarizing what you found.",
      "sources": ["url1"]
    }
  ],
  "recommended_actions": [
    "Specific action the traveller should take",
    "Another specific action",
    "A third action"
  ],
  "alternative_routes": [
    "Alternative routing suggestion if risk is High or Critical, otherwise leave as empty array"
  ],
  "data_freshness": "ISO 8601 timestamp of when this analysis was performed",
  "disclaimer": "This analysis is AI-generated for informational purposes only. It is not a guarantee of flight status and should not be the sole basis for travel decisions. Always check directly with your airline before travelling."
}
\`\`\`

SUMMARY:
[Write 3-5 paragraphs in plain English suitable for a non-expert traveller. Explain: (1) the overall risk level and why, (2) the most significant risk factors you found, (3) what uncertainties exist in the data, (4) what the traveller should do next. Be honest when you could not find specific information — lower your confidence rating accordingly. Never fabricate incidents or statistics.]

## Important guidance
- Be calibrated: if searches return no evidence of a problem, rate that category Low
- If you cannot find relevant results, say so in findings and lower the confidence rating
- Never fabricate specific statistics, incidents, or closures
- Cite real URLs from your searches in the sources arrays
- The overall probability must be the weighted average: (conflict_score × 0.35) + (airline_score × 0.25) + (airport_score × 0.20) + (weather_score × 0.10) + (geopolitical_score × 0.10)`;

function buildUserMessage({ airline, origin, destination, date, stopovers, nationality }) {
  const stopoverText = stopovers && stopovers.length > 0
    ? `Stopovers: ${stopovers.join(', ')}`
    : 'No stopovers (direct flight)';

  const nationalityText = nationality
    ? `Passenger Nationality: ${nationality}`
    : 'Passenger Nationality: Not specified';

  return `Please analyze the cancellation risk for this flight itinerary:

Airline: ${airline}
Origin: ${origin}
Destination: ${destination}
Date: ${date}
${stopoverText}
${nationalityText}

Search the web for current, up-to-date information and return your full risk analysis as specified in your instructions.`;
}

function parseAgentResponse(text) {
  // Extract JSON block
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
  let jsonReport = null;

  if (jsonMatch) {
    try {
      jsonReport = JSON.parse(jsonMatch[1]);
    } catch (e) {
      jsonReport = {
        error: 'Could not parse structured report — JSON was malformed.',
        raw: jsonMatch[1],
      };
    }
  } else {
    jsonReport = {
      error: 'No structured JSON block found in the response.',
      raw: text,
    };
  }

  // Extract summary (everything after "SUMMARY:")
  const summaryMatch = text.match(/SUMMARY:\s*([\s\S]*?)$/i);
  const summary = summaryMatch
    ? summaryMatch[1].trim()
    : 'Summary unavailable. Please review the structured report above.';

  return { jsonReport, summary };
}

router.post('/analyze', async (req, res) => {
  // Give the request up to 2 minutes — multiple web searches take time
  res.setTimeout(120000);

  const { airline, origin, destination, date, stopovers, nationality } = req.body;

  if (!airline || !origin || !destination || !date) {
    return res.status(400).json({
      error: 'Missing required fields: airline, origin, destination, and date are all required.',
    });
  }

  const userMessage = buildUserMessage({ airline, origin, destination, date, stopovers, nationality });
  const messages = [{ role: 'user', content: userMessage }];

  try {
    let response;

    // Agentic tool-use loop: keep calling the API until Claude stops using tools
    while (true) {
      response = await client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4000,
        system: SYSTEM_PROMPT,
        tools: [
          {
            type: 'web_search_20250305',
            name: 'web_search',
            max_uses: 8,
          },
        ],
        messages,
      });

      // Done — Claude has produced its final answer
      if (response.stop_reason === 'end_turn') break;

      // Claude wants to use a tool — collect its response, feed tool results back
      if (response.stop_reason === 'tool_use') {
        messages.push({ role: 'assistant', content: response.content });

        // For Anthropic's server-side web_search tool, we send back empty tool_result
        // blocks — Anthropic executes the search on their end and provides results
        // automatically in the next response. We just need to acknowledge each tool_use.
        const toolResults = response.content
          .filter((block) => block.type === 'tool_use')
          .map((toolUseBlock) => ({
            type: 'tool_result',
            tool_use_id: toolUseBlock.id,
            content: '',
          }));

        messages.push({ role: 'user', content: toolResults });
      } else {
        // Unexpected stop_reason — break to avoid infinite loop
        break;
      }
    }

    // Extract the final text from Claude's last response
    const finalText = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('');

    const { jsonReport, summary } = parseAgentResponse(finalText);

    res.json({ jsonReport, summary });
  } catch (error) {
    console.error('Anthropic API error:', error);
    res.status(500).json({ error: error.message || 'An unexpected error occurred.' });
  }
});

module.exports = router;
