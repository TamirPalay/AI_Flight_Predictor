const express = require("express");
const Groq = require("groq-sdk");
const router = express.Router();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_CONTENT = [
  "You are an expert flight risk analyst with a web_search tool.",
  "Use it to find CURRENT real-world information about the given flight itinerary.",
  "",
  "Search across these 5 risk categories:",
  "1. Active conflict / airspace closures (weight: 35%) - conflicts near route, NOTAMs, airspace closures, suspension notices",
  "2. Airline operational status (weight: 25%) - route suspensions, strikes, groundings, financial instability",
  "3. Airport operational status (weight: 20%) - runway closures, capacity restrictions, security incidents",
  "4. Weather / seasonal risk (weight: 10%) - severe weather forecasts, seasonal disruption patterns",
  "5. Geopolitical / diplomatic risk (weight: 10%) - travel advisories, sanctions, overflight bans",
  "",
  "Risk levels: Low=0-20%, Medium=20-50%, High=50-80%, Critical=80-100%",
  "Overall probability = (conflict x 0.35) + (airline x 0.25) + (airport x 0.20) + (weather x 0.10) + (geo x 0.10)",
  "",
  "After completing searches, return EXACTLY this format:",
  "",
  "```json",
  "{",
  "  \"flight\": { \"airline\": \"\", \"origin\": \"\", \"destination\": \"\", \"date\": \"\", \"stopovers\": [] },",
  "  \"overall_cancellation_probability\": \"XX%\",",
  "  \"confidence\": \"Low | Medium | High\",",
  "  \"trajectory\": \"Stable | Deteriorating | Improving | Unknown\",",
  "  \"risk_factors\": [",
  "    { \"category\": \"Active Conflict / Airspace Closures\", \"weight\": \"35%\", \"risk_level\": \"Low | Medium | High | Critical\", \"score\": \"XX%\", \"findings\": \"2-3 sentence summary.\", \"sources\": [\"url1\"] },",
  "    { \"category\": \"Airline Operational Status\", \"weight\": \"25%\", \"risk_level\": \"Low | Medium | High | Critical\", \"score\": \"XX%\", \"findings\": \"2-3 sentence summary.\", \"sources\": [\"url1\"] },",
  "    { \"category\": \"Airport Operational Status\", \"weight\": \"20%\", \"risk_level\": \"Low | Medium | High | Critical\", \"score\": \"XX%\", \"findings\": \"2-3 sentence summary.\", \"sources\": [\"url1\"] },",
  "    { \"category\": \"Weather / Seasonal Risk\", \"weight\": \"10%\", \"risk_level\": \"Low | Medium | High | Critical\", \"score\": \"XX%\", \"findings\": \"2-3 sentence summary.\", \"sources\": [\"url1\"] },",
  "    { \"category\": \"Geopolitical / Diplomatic Risk\", \"weight\": \"10%\", \"risk_level\": \"Low | Medium | High | Critical\", \"score\": \"XX%\", \"findings\": \"2-3 sentence summary.\", \"sources\": [\"url1\"] }",
  "  ],",
  "  \"recommended_actions\": [\"action 1\", \"action 2\", \"action 3\"],",
  "  \"alternative_routes\": [],",
  "  \"data_freshness\": \"ISO 8601 timestamp\",",
  "  \"disclaimer\": \"This analysis is AI-generated for informational purposes only. Always check with your airline before travelling.\"",
  "}",
  "```",
  "",
  "SUMMARY:",
  "[3-5 plain English paragraphs: overall risk and why, key findings, uncertainties, what the traveller should do. Never fabricate incidents.]",
].join("\n");

const SEARCH_TOOL = {
  type: "function",
  function: {
    name: "web_search",
    description: "Search the web for current news and information on a topic.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "The search query string" },
      },
      required: ["query"],
    },
  },
};

async function executeSearch(query) {
  const response = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": process.env.SERPER_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ q: query, num: 5 }),
  });
  if (!response.ok) return "Search failed: " + response.status;
  const data = await response.json();
  return (
    (data.organic || [])
      .slice(0, 5)
      .map((r) => "Title: " + r.title + "\nURL: " + r.link + "\nSnippet: " + (r.snippet || ""))
      .join("\n\n") || "No results found."
  );
}

function buildUserMessage({ airline, origin, destination, date, stopovers, nationality }) {
  const stopoverText =
    stopovers && stopovers.length > 0 ? "Stopovers: " + stopovers.join(", ") : "No stopovers (direct flight)";
  const nationalityText = nationality
    ? "Passenger Nationality: " + nationality
    : "Passenger Nationality: Not specified";
  return (
    "Analyze cancellation risk for this flight:\n\n" +
    "Airline: " + airline + "\n" +
    "Origin: " + origin + "\n" +
    "Destination: " + destination + "\n" +
    "Date: " + date + "\n" +
    stopoverText + "\n" +
    nationalityText + "\n\n" +
    "Use web_search to find current information, then return your full analysis exactly as specified."
  );
}

function parseAgentResponse(text) {
  const jsonMatch = text.match(/```json[\s\S]*?```/);
  let jsonReport = null;
  if (jsonMatch) {
    const inner = jsonMatch[0].replace(/^```json/, "").replace(/```$/, "").trim();
    try {
      jsonReport = JSON.parse(inner);
    } catch (e) {
      jsonReport = { error: "JSON was malformed.", raw: inner };
    }
  } else {
    jsonReport = { error: "No JSON block found in response.", raw: text };
  }
  const summaryMatch = text.match(/SUMMARY:[\s\S]*$/i);
  const summary = summaryMatch ? summaryMatch[0].replace(/^SUMMARY:/i, "").trim() : "Summary unavailable.";
  return { jsonReport, summary };
}

router.post("/analyze", async (req, res) => {
  res.setTimeout(120000);
  const { airline, origin, destination, date, stopovers, nationality } = req.body;
  if (!airline || !origin || !destination || !date) {
    return res
      .status(400)
      .json({ error: "Missing required fields: airline, origin, destination, and date." });
  }

  const messages = [
    { role: "system", content: SYSTEM_CONTENT },
    { role: "user", content: buildUserMessage({ airline, origin, destination, date, stopovers, nationality }) },
  ];

  let searchCount = 0;
  const MAX_SEARCHES = 8;

  try {
    while (true) {
      const response = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        max_tokens: 4000,
        messages,
        tools: searchCount < MAX_SEARCHES ? [SEARCH_TOOL] : undefined,
        tool_choice: searchCount < MAX_SEARCHES ? "auto" : undefined,
      });

      const choice = response.choices[0];
      const message = choice.message;

      if (choice.finish_reason === "stop" || !message.tool_calls || message.tool_calls.length === 0) {
        const finalText = message.content || "";
        const { jsonReport, summary } = parseAgentResponse(finalText);
        return res.json({ jsonReport, summary });
      }

      messages.push(message);
      for (const toolCall of message.tool_calls) {
        searchCount++;
        const args = JSON.parse(toolCall.function.arguments);
        console.log("Search " + searchCount + ": " + args.query);
        const searchResult = await executeSearch(args.query);
        messages.push({ role: "tool", tool_call_id: toolCall.id, content: searchResult });
      }
    }
  } catch (error) {
    console.error("API error:", error);
    res.status(500).json({ error: error.message || "An unexpected error occurred." });
  }
});

module.exports = router;
