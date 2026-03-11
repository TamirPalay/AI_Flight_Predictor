# AI Flight Cancellation Risk Agent

A research and planning tool that helps travellers assess the likelihood of a booked flight being disrupted before they travel.

## What it does

You enter a flight (airline, route, date, any stopovers) and the agent:

1. Runs targeted web searches across 5 risk categories
2. Scores each category and combines them into an overall cancellation probability
3. Returns a structured JSON report and a plain-English summary
4. Recommends specific actions you should take

## Risk categories

| Category | Weight |
|---|---|
| Active conflict / airspace closures | 35% |
| Airline operational status | 25% |
| Airport operational status | 20% |
| Weather / seasonal risk | 10% |
| Geopolitical / diplomatic risk | 10% |

## Tech stack

- **Frontend** — React (Vite)
- **Backend** — Node.js + Express
- **AI model** — Groq (llama-3.3-70b-versatile) — free, no credit card required
- **Web search** — Serper.dev — free tier (2,500 searches)

## Setup

### 1. Get your free API keys

- **Groq** — sign up at [console.groq.com](https://console.groq.com) and create an API key
- **Serper** — sign up at [serper.dev](https://serper.dev) and copy your API key (2,500 free searches)

No credit card is required for either service.

### 2. Add your keys

Create a `.env` file in the `server/` folder:

```
GROQ_API_KEY=your_groq_key_here
SERPER_API_KEY=your_serper_key_here
```

### 3. Install dependencies

```bash
npm run install:all
```

### 4. Run the app

```bash
npm run dev
```

The app will open at `http://localhost:5173`. The backend runs on port `3001`.

## Example query

```
Airline: Ethiopian Airlines
Route: Tel Aviv (TLV) → Addis Ababa (ADD) → Johannesburg (JNB)
Date: 23 March 2026
Passenger nationality: Israeli
```

## Disclaimer

This tool provides AI-generated risk estimates for informational purposes only. It is not a guarantee of flight status. Always check directly with your airline before travelling.