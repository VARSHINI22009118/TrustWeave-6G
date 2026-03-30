// src/utils/constants.js

export const COLORS = {
  bg: {
    primary:   '#020b18',
    secondary: '#030f1f',
    card:      '#041525',
    cardHover: '#061d33',
    border:    '#0a2a45',
    borderBright: '#0d5a8a',
  },
  cyan:   '#00d4ff',
  cyanDim:'#0099bb',
  green:  '#00ff88',
  yellow: '#ffd700',
  orange: '#ff8c00',
  red:    '#ff3366',
  redDim: '#cc1144',
  purple: '#7c3aed',
  text: {
    primary:   '#e0f4ff',
    secondary: '#6ba3c4',
    dim:       '#2a5a7a',
  }
};

export const DECISION_CONFIG = {
  Allow: {
    color: '#00ff88', label: 'TRUSTED',  icon: '✓',
    bg: 'rgba(0,255,136,0.08)', border: 'rgba(0,255,136,0.3)',
    glow: '0 0 20px rgba(0,255,136,0.3)',
  },
  Monitor: {
    color: '#ffd700', label: 'MONITOR', icon: '◉',
    bg: 'rgba(255,215,0,0.08)', border: 'rgba(255,215,0,0.3)',
    glow: '0 0 20px rgba(255,215,0,0.3)',
  },
  Restrict: {
    color: '#ff8c00', label: 'RESTRICT', icon: '⚠',
    bg: 'rgba(255,140,0,0.08)', border: 'rgba(255,140,0,0.3)',
    glow: '0 0 20px rgba(255,140,0,0.3)',
  },
  Block: {
    color: '#ff3366', label: 'BLOCKED',  icon: '✕',
    bg: 'rgba(255,51,102,0.08)', border: 'rgba(255,51,102,0.3)',
    glow: '0 0 20px rgba(255,51,102,0.3)',
  },
};

export const THRESHOLDS = {
  allow:    80,
  monitor:  60,
  restrict: 40,
};

export const API_BASE = 'http://localhost:8000/api';

export const CHART_COLORS = {
  normal:     '#00ff88',
  suspicious: '#ffd700',
  threats:    '#ff3366',
  line:       '#00d4ff',
  grid:       'rgba(0,212,255,0.08)',
};