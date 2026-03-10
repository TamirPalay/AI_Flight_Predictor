import OverallScoreBanner from './OverallScoreBanner';
import RiskFactorCard from './RiskFactorCard';
import SummaryPanel from './SummaryPanel';

export default function ResultsDashboard({ jsonReport, summary, onReset }) {
  // If parsing failed, show a friendly error
  if (!jsonReport || jsonReport.error) {
    return (
      <div style={styles.errorBox}>
        <h3 style={styles.errorTitle}>Could not parse structured report</h3>
        <p style={styles.errorText}>
          The AI returned a response but it could not be fully parsed into a structured report.
          Here is the raw output:
        </p>
        <pre style={styles.pre}>{jsonReport?.raw || summary}</pre>
        <button style={styles.resetBtn} onClick={onReset}>Try Again</button>
      </div>
    );
  }

  const hasAlternatives = jsonReport.alternative_routes && jsonReport.alternative_routes.length > 0;

  return (
    <div style={styles.container}>
      <div style={styles.topBar}>
        <h2 style={styles.pageTitle}>Risk Analysis Report</h2>
        <button style={styles.resetBtn} onClick={onReset}>← New Analysis</button>
      </div>

      {/* Overall score banner */}
      <OverallScoreBanner
        probability={jsonReport.overall_cancellation_probability}
        confidence={jsonReport.confidence}
        trajectory={jsonReport.trajectory}
        flight={jsonReport.flight}
      />

      {/* Recommended actions */}
      {jsonReport.recommended_actions?.length > 0 && (
        <div style={styles.actionsCard}>
          <h3 style={styles.cardTitle}>Recommended Actions</h3>
          <ul style={styles.actionList}>
            {jsonReport.recommended_actions.map((action, i) => (
              <li key={i} style={styles.actionItem}>
                <span style={styles.actionBullet}>✓</span>
                {action}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Alternative routes */}
      {hasAlternatives && (
        <div style={styles.altCard}>
          <h3 style={styles.cardTitle}>Alternative Routes to Consider</h3>
          <ul style={styles.actionList}>
            {jsonReport.alternative_routes.map((route, i) => (
              <li key={i} style={styles.actionItem}>
                <span style={styles.actionBullet}>→</span>
                {route}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Risk factor cards */}
      {jsonReport.risk_factors?.length > 0 && (
        <div>
          <h3 style={styles.sectionTitle}>Risk Factors Breakdown</h3>
          <div style={styles.cardsGrid}>
            {jsonReport.risk_factors.map((factor, i) => (
              <RiskFactorCard key={i} factor={factor} />
            ))}
          </div>
        </div>
      )}

      {/* Plain-English summary */}
      {summary && <SummaryPanel summary={summary} />}

      {/* Footer */}
      <div style={styles.footer}>
        <p style={styles.disclaimer}>{jsonReport.disclaimer}</p>
        {jsonReport.data_freshness && (
          <p style={styles.timestamp}>
            Analysis generated: {new Date(jsonReport.data_freshness).toLocaleString()}
          </p>
        )}
        <button style={styles.resetBtn} onClick={onReset}>Run Another Analysis</button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
    maxWidth: '900px',
    margin: '0 auto',
    padding: '0 16px 40px',
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: '1.4rem',
    fontWeight: 800,
    color: '#1e293b',
    margin: 0,
  },
  resetBtn: {
    background: '#f1f5f9',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '8px 16px',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'pointer',
    color: '#475569',
  },
  actionsCard: {
    background: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: '12px',
    padding: '20px 24px',
  },
  altCard: {
    background: '#eff6ff',
    border: '1px solid #bfdbfe',
    borderRadius: '12px',
    padding: '20px 24px',
  },
  cardTitle: {
    fontSize: '1rem',
    fontWeight: 700,
    color: '#1e293b',
    margin: '0 0 14px',
  },
  actionList: {
    margin: 0,
    padding: 0,
    listStyle: 'none',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  actionItem: {
    display: 'flex',
    gap: '10px',
    fontSize: '0.9rem',
    color: '#374151',
    lineHeight: 1.5,
  },
  actionBullet: {
    fontWeight: 700,
    color: '#16a34a',
    flexShrink: 0,
  },
  sectionTitle: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#1e293b',
    margin: '0 0 16px',
  },
  cardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
    gap: '16px',
  },
  footer: {
    borderTop: '1px solid #e2e8f0',
    paddingTop: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    alignItems: 'center',
    textAlign: 'center',
  },
  disclaimer: {
    fontSize: '0.8rem',
    color: '#94a3b8',
    maxWidth: '680px',
    lineHeight: 1.5,
    margin: 0,
  },
  timestamp: {
    fontSize: '0.78rem',
    color: '#cbd5e1',
    margin: 0,
  },
  errorBox: {
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '12px',
    padding: '24px',
    maxWidth: '900px',
    margin: '0 auto',
  },
  errorTitle: {
    color: '#b91c1c',
    margin: '0 0 8px',
  },
  errorText: {
    color: '#7f1d1d',
    margin: '0 0 12px',
    fontSize: '0.9rem',
  },
  pre: {
    background: '#fff5f5',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    padding: '12px',
    overflow: 'auto',
    fontSize: '0.8rem',
    color: '#374151',
    whiteSpace: 'pre-wrap',
    maxHeight: '400px',
  },
};
