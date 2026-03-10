import { useState } from 'react';
import { getRiskColors } from '../utils/riskColors';

export default function RiskFactorCard({ factor }) {
  const [showSources, setShowSources] = useState(false);
  const colors = getRiskColors(factor.risk_level);
  const scoreNum = parseInt(factor.score, 10) || 0;

  return (
    <div style={{ ...styles.card, borderColor: colors.border, background: colors.bg }}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.category}>{factor.category}</span>
          <span style={styles.weight}>Weight: {factor.weight}</span>
        </div>
        <div style={{ ...styles.badge, background: colors.badge }}>
          {factor.risk_level}
        </div>
      </div>

      <div style={styles.scoreRow}>
        <span style={{ ...styles.scoreNum, color: colors.text }}>{factor.score}</span>
        <div style={styles.barOuter}>
          <div
            style={{
              ...styles.barInner,
              width: `${scoreNum}%`,
              background: colors.badge,
            }}
          />
        </div>
      </div>

      <p style={styles.findings}>{factor.findings}</p>

      {factor.sources && factor.sources.length > 0 && (
        <div>
          <button
            style={styles.sourcesToggle}
            onClick={() => setShowSources((v) => !v)}
          >
            {showSources ? 'Hide sources ▲' : `View ${factor.sources.length} source(s) ▼`}
          </button>
          {showSources && (
            <ul style={styles.sourceList}>
              {factor.sources.map((url, i) => (
                <li key={i}>
                  <a href={url} target="_blank" rel="noopener noreferrer" style={styles.sourceLink}>
                    {url}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  card: {
    border: '1px solid',
    borderRadius: '12px',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '8px',
  },
  headerLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  category: {
    fontWeight: 700,
    fontSize: '0.95rem',
    color: '#1e293b',
  },
  weight: {
    fontSize: '0.78rem',
    color: '#94a3b8',
    fontWeight: 500,
  },
  badge: {
    color: '#fff',
    fontSize: '0.75rem',
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: '20px',
    whiteSpace: 'nowrap',
  },
  scoreRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  scoreNum: {
    fontSize: '1.4rem',
    fontWeight: 800,
    minWidth: '44px',
  },
  barOuter: {
    flex: 1,
    background: '#e2e8f0',
    borderRadius: '4px',
    height: '8px',
    overflow: 'hidden',
  },
  barInner: {
    height: '100%',
    borderRadius: '4px',
    transition: 'width 0.6s ease',
  },
  findings: {
    fontSize: '0.9rem',
    color: '#475569',
    lineHeight: 1.6,
    margin: 0,
  },
  sourcesToggle: {
    background: 'none',
    border: 'none',
    color: '#3b82f6',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 600,
    padding: 0,
  },
  sourceList: {
    margin: '6px 0 0',
    padding: '0 0 0 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  sourceLink: {
    color: '#3b82f6',
    fontSize: '0.8rem',
    wordBreak: 'break-all',
  },
};
