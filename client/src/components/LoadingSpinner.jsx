export default function LoadingSpinner() {
  return (
    <div style={styles.container}>
      <div style={styles.spinner} />
      <h2 style={styles.title}>Analyzing your flight...</h2>
      <p style={styles.subtitle}>Searching the web across 5 risk categories</p>
      <p style={styles.note}>This may take up to 60 seconds</p>
      <div style={styles.categories}>
        {[
          '🔴 Active conflict & airspace closures',
          '✈️  Airline operational status',
          '🛫 Airport operational status',
          '🌩️  Weather & seasonal risk',
          '🌐 Geopolitical & diplomatic risk',
        ].map((cat) => (
          <div key={cat} style={styles.categoryItem}>{cat}</div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '60px 20px',
    gap: '12px',
  },
  spinner: {
    width: '56px',
    height: '56px',
    border: '5px solid #e2e8f0',
    borderTop: '5px solid #3b82f6',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '8px',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#1e293b',
    margin: 0,
  },
  subtitle: {
    fontSize: '1rem',
    color: '#475569',
    margin: 0,
  },
  note: {
    fontSize: '0.875rem',
    color: '#94a3b8',
    margin: '4px 0 16px',
  },
  categories: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    textAlign: 'left',
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '16px 24px',
  },
  categoryItem: {
    fontSize: '0.9rem',
    color: '#64748b',
  },
};
