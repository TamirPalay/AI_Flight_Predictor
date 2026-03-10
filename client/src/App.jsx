import { useState } from 'react';
import FlightForm from './components/FlightForm';
import LoadingSpinner from './components/LoadingSpinner';
import ResultsDashboard from './components/ResultsDashboard';

export default function App() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  async function handleSubmit(flightData) {
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(flightData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Server error. Please try again.');
      }

      setResults(data);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setResults(null);
    setError(null);
  }

  return (
    <div style={styles.page}>
      <div style={styles.content}>
        {!loading && !results && (
          <FlightForm onSubmit={handleSubmit} loading={loading} />
        )}

        {loading && <LoadingSpinner />}

        {error && !loading && (
          <div style={styles.errorBox}>
            <h3 style={styles.errorTitle}>Error</h3>
            <p style={styles.errorText}>{error}</p>
            <button style={styles.retryBtn} onClick={handleReset}>Try Again</button>
          </div>
        )}

        {results && !loading && (
          <ResultsDashboard
            jsonReport={results.jsonReport}
            summary={results.summary}
            onReset={handleReset}
          />
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f8fafc',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    padding: '40px 16px',
  },
  content: {
    maxWidth: '960px',
    margin: '0 auto',
  },
  errorBox: {
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '12px',
    padding: '28px',
    maxWidth: '600px',
    margin: '0 auto',
    textAlign: 'center',
  },
  errorTitle: {
    color: '#b91c1c',
    margin: '0 0 8px',
    fontSize: '1.2rem',
  },
  errorText: {
    color: '#7f1d1d',
    margin: '0 0 16px',
    fontSize: '0.95rem',
  },
  retryBtn: {
    background: '#ef4444',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 20px',
    fontSize: '0.9rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
};
