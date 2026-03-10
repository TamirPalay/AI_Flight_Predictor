import { useState } from 'react';

const today = new Date().toISOString().split('T')[0];

export default function FlightForm({ onSubmit, loading }) {
  const [form, setForm] = useState({
    airline: '',
    origin: '',
    destination: '',
    date: '',
    stopovers: '',
    nationality: '',
  });
  const [formError, setFormError] = useState('');

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.airline || !form.origin || !form.destination || !form.date) {
      setFormError('Please fill in Airline, Origin, Destination, and Date.');
      return;
    }
    setFormError('');
    const stopoverArray = form.stopovers
      ? form.stopovers.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    onSubmit({ ...form, stopovers: stopoverArray });
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.header}>
        <div style={styles.icon}>✈️</div>
        <h1 style={styles.title}>Flight Cancellation Risk Analyzer</h1>
        <p style={styles.subtitle}>
          Enter your flight details and our AI agent will search the web for current risks
          across 5 categories and estimate the probability of disruption.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.row}>
          <Field label="Airline *" name="airline" placeholder="e.g. Ethiopian Airlines" value={form.airline} onChange={handleChange} />
          <Field label="Travel Date *" name="date" type="date" min={today} value={form.date} onChange={handleChange} />
        </div>

        <div style={styles.row}>
          <Field label="Origin Airport *" name="origin" placeholder="e.g. TLV – Tel Aviv" value={form.origin} onChange={handleChange} />
          <Field label="Destination Airport *" name="destination" placeholder="e.g. JNB – Johannesburg" value={form.destination} onChange={handleChange} />
        </div>

        <div style={styles.row}>
          <Field
            label="Stopovers"
            name="stopovers"
            placeholder="e.g. ADD – Addis Ababa (comma-separated, leave blank if direct)"
            value={form.stopovers}
            onChange={handleChange}
          />
          <Field label="Passenger Nationality" name="nationality" placeholder="e.g. Israeli" value={form.nationality} onChange={handleChange} />
        </div>

        {formError && <p style={styles.error}>{formError}</p>}

        <button type="submit" disabled={loading} style={loading ? { ...styles.button, ...styles.buttonDisabled } : styles.button}>
          {loading ? 'Analyzing...' : 'Analyze Flight Risk'}
        </button>
      </form>

      <div style={styles.example}>
        <strong>Example query:</strong> Airline: Ethiopian Airlines · Origin: TLV · Destination: JNB · Date: 2026-03-23 · Stopovers: ADD
      </div>
    </div>
  );
}

function Field({ label, name, placeholder, value, onChange, type = 'text', min }) {
  return (
    <div style={fieldStyles.wrapper}>
      <label style={fieldStyles.label}>{label}</label>
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        min={min}
        style={fieldStyles.input}
      />
    </div>
  );
}

const styles = {
  wrapper: {
    maxWidth: '760px',
    margin: '0 auto',
    padding: '0 16px',
  },
  header: {
    textAlign: 'center',
    marginBottom: '32px',
  },
  icon: {
    fontSize: '3rem',
    marginBottom: '8px',
  },
  title: {
    fontSize: '2rem',
    fontWeight: 800,
    color: '#1e293b',
    margin: '0 0 12px',
  },
  subtitle: {
    fontSize: '1rem',
    color: '#64748b',
    maxWidth: '560px',
    margin: '0 auto',
    lineHeight: 1.6,
  },
  form: {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '16px',
    padding: '32px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.07)',
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px',
  },
  error: {
    color: '#b91c1c',
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    padding: '10px 14px',
    margin: 0,
    fontSize: '0.9rem',
  },
  button: {
    background: '#3b82f6',
    color: '#ffffff',
    border: 'none',
    borderRadius: '10px',
    padding: '14px',
    fontSize: '1rem',
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'background 0.2s',
  },
  buttonDisabled: {
    background: '#93c5fd',
    cursor: 'not-allowed',
  },
  example: {
    marginTop: '16px',
    textAlign: 'center',
    fontSize: '0.85rem',
    color: '#94a3b8',
  },
};

const fieldStyles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '0.875rem',
    fontWeight: 600,
    color: '#374151',
  },
  input: {
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '0.95rem',
    color: '#1e293b',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  },
};
