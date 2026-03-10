export const RISK_COLORS = {
  Low:      { bg: '#f0fdf4', border: '#22c55e', text: '#15803d', badge: '#22c55e' },
  Medium:   { bg: '#fefce8', border: '#eab308', text: '#a16207', badge: '#eab308' },
  High:     { bg: '#fff7ed', border: '#f97316', text: '#c2410c', badge: '#f97316' },
  Critical: { bg: '#fef2f2', border: '#ef4444', text: '#b91c1c', badge: '#ef4444' },
};

export function getRiskColors(riskLevel) {
  return RISK_COLORS[riskLevel] || RISK_COLORS.Low;
}

// Map an overall probability string like "34%" to a risk level label
export function probabilityToRiskLevel(probabilityStr) {
  const num = parseInt(probabilityStr, 10);
  if (isNaN(num)) return 'Low';
  if (num >= 80) return 'Critical';
  if (num >= 50) return 'High';
  if (num >= 20) return 'Medium';
  return 'Low';
}
