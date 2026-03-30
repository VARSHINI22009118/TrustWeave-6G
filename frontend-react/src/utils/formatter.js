// src/utils/formatters.js

export const formatTime = (iso) => {
  if (!iso) return 'N/A';
  const d = new Date(iso);
  return `[${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}]`;
};

export const formatDate = (iso) => {
  if (!iso) return 'N/A';
  return new Date(iso).toLocaleString();
};

export const formatScore = (score) => {
  if (score === null || score === undefined) return '—';
  return Number(score).toFixed(1);
};

export const formatNumber = (n) => {
  if (n === null || n === undefined) return '—';
  if (n >= 1_000_000) return `${(n/1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n/1_000).toFixed(1)}K`;
  return String(n);
};

export const getDecisionColor = (decision) => {
  const map = {
    Allow:    '#00ff88',
    Monitor:  '#ffd700',
    Restrict: '#ff8c00',
    Block:    '#ff3366',
  };
  return map[decision] || '#6ba3c4';
};

export const getDecisionIcon = (decision) => {
  const map = {
    Allow: '✓', Monitor: '◉', Restrict: '⚠', Block: '✕',
  };
  return map[decision] || '?';
};

export const truncate = (str, len = 60) => {
  if (!str) return '';
  return str.length > len ? str.slice(0, len) + '…' : str;
};