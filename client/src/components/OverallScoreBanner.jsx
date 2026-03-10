import { getRiskColors, probabilityToRiskLevel } from '../utils/riskColors';

const TRAJECTORY_ICONS = {
  Stable: '→',
  Improving: '↑',
  Deteriorating: '↓',
  Unknown: '?',
};

const TRAJECTORY_COLORS = {
  Stable: '#64748b',
  Improving: '#16a34a',
  Deteriorating: '#dc2626',
  Unknown: '#94a3b8',
};

export default function OverallScoreBanner({ probability, confidence, trajectory, flight }) {
  const riskLevel = probabilityToRiskLevel(probability);
  const colors = getRiskColors(riskLevel);
  const icon = TRAJECTORY_ICONS[trajectory] || '?';
  const trajColor = TRAJECTORY_COLORS[trajectory] || '#94a3b8';

  return (
    <div style={{ ...styles.banner, background: colors.bg, borderColor: colors.border }}>
      <div style={styles.left}>
        <div style={{ ...styles.probability, color: colors.text }}>{probability}</div>
        <div style={styles.label}>Cancellation Probability</div>
        <div style={{ ...styles.riskBadge, background: colors.badge }}>
          {riskLevel} Risk
        </div>
      </div>

      <div style={styles.center}>
        {flight && (
          <div style={styles.flightInfo}>
            <span style={styles.flightAirline}>{flight.airline}</span>
            <span style={styles.flightRoute}>
              {flight.origin} → {flight.stopovers?.length > 0 ? flight.stopovers.join(' → ') + ' → ' : ''}{flight.destination}
            </span>
            <span style={styles.flightDate}>{flight.date}</span>
          </div>
        )}
      </div>

      <div style={styles.right}>
        <div style={styles.metaItem}>
          <span style={styles.metaLabel}>Confidence</span>
          <span style={styles.metaValue}>{confidence}</span>
        </div>
        <div style={styles.metaItem}>
          <span style={styles.metaLabel}>Trajectory</span>
          <span style={{ ...styles.metaValue, color: trajColor }}>
            {icon} {trajectory}
          </span>
        </div>
      </div>
    </div>
  );
}

const styles = {
  banner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    border: '2px solid',
    borderRadius: '16px',
    padding: '28px 32px',
    gap: '24px',
    flexWrap: 'wrap',
  },
  left: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '6px',
  },
  probability: {
    fontSize: '3.5rem',
    fontWeight: 900,
    lineHeight: 1,
  },
  label: {
    fontSize: '0.85rem',
    color: '#64748b',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  riskBadge: {
    color: '#ffffff',
    fontSize: '0.8rem',
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: '20px',
    display: 'inline-block',
  },
  center: {
    flex: 1,
    textAlign: 'center',
  },
  flightInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  flightAirline: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#1e293b',
  },
  flightRoute: {
    fontSize: '1rem',
    color: '#475569',
  },
  flightDate: {
    fontSize: '0.875rem',
    color: '#94a3b8',
  },
  right: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    alignItems: 'flex-end',
  },
  metaItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '2px',
  },
  metaLabel: {
    fontSize: '0.75rem',
    color: '#94a3b8',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  metaValue: {
    fontSize: '1rem',
    fontWeight: 700,
    color: '#1e293b',
  },
};
