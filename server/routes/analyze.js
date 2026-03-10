const express = require("express");
const Groq = require("groq-sdk");
const router = express.Router();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Build targeted search queries for each risk category
function buildSearchQueries(airline, origin, destination, date, stopovers) {
  const year = new Date().getFullYear();
  const stopoverStr = stopovers && stopovers.length > 0 ? stopovers.join(" ") : "";
  const queries = [
    // Conflict / airspace
    `airspace closure conflict ${origin} ${destination} ${year}`,
    `${origin} ${destination} flight ban suspension ${year}`,
    // Airline status
    `${airline} airline suspension cancellation news ${year}`,
    `${airline} financial stability operational status ${year}`,
    // Airport status
    `${origin} airport closed disruption news ${year}`,
    `${destination} airport closed disruption news ${year}`,
    // Weather
    `weather disruption ${destination} ${date}`,
    // Geopolitical
    `travel advisory ${destination} sanctions overflight ban ${year}`,
  ];
  if (stopoverStr) {
    queries.push(`airspace conflict closure ${stopoverStr} overflight ${year}`);
  }
  return queries;
}

async function runSearch(query) {
  try {
    const response = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": process.env.SERPER_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: query, num: 5 }),
    });
    if (!response.ok) return "Search failed (" + response.status + ") for: " + query;
    const data = await response.json();
    return (data.organic || [])
      .slice(0, 5)
      .map((r) => "  Title: " + r.title + "\n  URL: " + r.link + "\n  Snippet: " + (r.snippet || ""))
      .join("\n\n") || "No results.";
  } catch (e) {
    return "Search error: " + e.message;
  }
}

async function gatherWebContext(airline, origin, destination, date, stopovers) {
  const queries = buildSearchQueries(airline, origin, destination, date, stopovers);
  console.log("Running " + queries.length + " web searches in parallel...");
  const results = await Promise.all(queries.map(runSearch));
  return queries
    .map((q, i) => "SEARCH QUERY: " + q + "\nRESULTS:\n" + results[i])
    .join("\n\n---\n\n");
}

const SYSTEM_CONTENT = [
  "You are an expert flight risk analyst. You will be given a set of web search results.",
  "Use them to assess the probability of flight cancellation or major disruption.",
  "",
  "Evaluate across these 5 risk categories:",
  "1. Active conflict / airspace closures (weight: 35%)",
  "2. Airline operational status (weight: 25%)",
  "3. Airport operational status (weight: 20%)",
  "4. Weather / seasonal risk (weight: 10%)",
  "5. Geopolitical / diplomatic risk (weight: 10%)",
  "",
  "Risk levels: Low=0-20%, Medium=20-50%, High=50-80%, Critical=80-100%",
  "Overall probability = (conflict x 0.35) + (airline x 0.25) + (airport x 0.20) + (weather x 0.10) + (geo x 0.10)",
  "",
  "Be calibrated: if searches show no evidence of a problem, rate that category Low.",
  "Never fabricate incidents or statistics. Use only what the search results show.",
  "If a category has no relevant results, note that and rate it Low with low confidence.",
  "",
  "Return EXACTLY this format — JSON block first, then SUMMARY section:",
  "",
  "```json",
  "{",
  "  \"flight\": { \"airline\": \"\", \"origin\": \"\", \"destination\": \"\", \"date\": \"\", \"stopovers\": [] },",
  "  \"overall_cancellation_probability\": \"XX%\",",
  "  \"confidence\": \"Low | Medium | High\",",
  "  \"trajectory\": \"Stable | Deteriorating | Improving | Unknown\",",
  "  \"risk_factors\": [",
  "    { \"category\": \"Active Conflict / Airspace Closures\", \"weight\": \"35%\", \"risk_level\": \"Low | Medium | High | Critical\", \"score\": \"XX%\", \"findings\": \"2-3 sentence summary based on search results.\", \"sources\": [\"url1\"] },",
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
  "[3-5 plain English paragraphs: overall risk and why, key findings, what is uncertain, what the traveller should do. Never fabricate incidents.]",
].join("\n");

function buildUserMessage({ airline, origin, destination, date, stopovers, nationality, webContext }) {
  const stopoverText =
    stopovers && stopovers.length > 0 ? "Stopovers: " + stopovers.join(", ") : "No stopovers (direct flight)";
  const nationalityText = nationality
    ? "Passenger Nationality: " + nationality
    : "Passenger Nationality: Not specified";
  return (
    "Flight to analyze:\n" +
    "Airline: " + airline + "\n" +
    "Origin: " + origin + "\n" +
    "Destination: " + destination + "\n" +
    "Date: " + date + "\n" +
    stopoverText + "\n" +
    nationalityText + "\n\n" +
    "=== WEB SEARCH RESULTS ===\n\n" +
    webContext + "\n\n" +
    "=== END OF SEARCH RESULTS ===\n\n" +
    "Based on the search results above, return your complete risk analysis exactly as specified."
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
    return res.status(400).json({ error: "Missing required fields: airline, origin, destination, and date." });
  }

  try {
    // Step 1: Run all web searches in parallel
    const webContext = await gatherWebContext(airline, origin, destination, date, stopovers);

    // Step 2: Send search results + flight details to Groq for analysis
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_tokens: 4000,
      messages: [
        { role: "system", content: SYSTEM_CONTENT },
        { role: "user", content: buildUserMessage({ airline, origin, destination, date, stopovers, nationality, webContext }) },
      ],
    });

    const finalText = response.choices[0].message.content || "";
    const { jsonReport, summary } = parseAgentResponse(finalText);
    res.json({ jsonReport, summary });
  } catch (error) {
    console.error("API error:", error);
    res.status(500).json({ error: error.message || "An unexpected error occurred." });
  }
});

module.exports = router;
