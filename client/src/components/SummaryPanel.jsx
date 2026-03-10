export default function SummaryPanel({ summary }) {
  const paragraphs = summary.split(/\n\n+/).filter(Boolean);

  return (
    <div style={styles.card}>
      <h3 style={styles.heading}>Plain-English Summary</h3>
      {paragraphs.map((para, i) => (
        <p key={i} style={styles.paragraph}>{para}</p>
      ))}
    </div>
  );
}

const styles = {
  card: {
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '24px',
  },
  heading: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#1e293b',
    margin: '0 0 16px',
  },
  paragraph: {
    fontSize: '0.95rem',
    color: '#475569',
    lineHeight: 1.75,
    margin: '0 0 12px',
  },
};
