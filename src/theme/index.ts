export const COLORS = {
  primary: '#0F172A',     // 60% - Deep Sapphire
  secondary: '#F8FAFC',   // 30% - Pearl White
  accent: '#C27A4E',      // 10% - Brushed Copper
  textMuted: '#64748B',   // Soft Gray
  white: '#FFFFFF',
  border: 'rgba(15, 23, 42, 0.05)',
  success: '#10B981',     // Green
  warning: '#F59E0B',     // Yellow/Orange
  error: '#EF4444'        // Red
};

export const SIZES = {
  base: 8,
  small: 12,
  font: 14,
  medium: 16,
  large: 18,
  extraLarge: 24,
  
  // App dimensions
  padding: 24,
  radius: 20
};

export const SHADOWS = {
  light: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 3,
  },
  heavy: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 5,
  }
};

export default { COLORS, SIZES, SHADOWS };
