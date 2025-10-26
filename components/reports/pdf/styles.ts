/**
 * PDF Report Styles
 * Phase 6: White-Label Reporting
 *
 * StyleSheet for React-PDF components
 */

import { StyleSheet } from '@react-pdf/renderer';

export const styles = StyleSheet.create({
  // Page layout
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 12,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },

  // Typography
  heading1: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#111827',
  },
  heading2: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#1F2937',
  },
  heading3: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#374151',
  },
  body: {
    fontSize: 12,
    lineHeight: 1.6,
    marginBottom: 8,
    color: '#4B5563',
  },
  bodySmall: {
    fontSize: 10,
    lineHeight: 1.5,
    color: '#6B7280',
  },

  // Cover page
  coverPage: {
    padding: 40,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  },
  coverTitle: {
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#111827',
    textAlign: 'center',
  },
  coverSubtitle: {
    fontSize: 24,
    marginBottom: 48,
    color: '#6B7280',
    textAlign: 'center',
  },
  coverLogo: {
    width: 200,
    height: 80,
    marginBottom: 40,
    objectFit: 'contain',
  },

  // Score display
  scoreContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginVertical: 20,
  },
  scoreValue: {
    fontSize: 64,
    fontWeight: 'bold',
    color: '#5B7CFF',
  },
  scoreLabel: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 8,
  },
  scoreBadge: {
    padding: '6 12',
    borderRadius: 4,
    marginTop: 12,
    fontSize: 12,
    fontWeight: 'bold',
  },
  scoreBadgeExcellent: {
    backgroundColor: '#D1FAE5',
    color: '#065F46',
  },
  scoreBadgeGood: {
    backgroundColor: '#DBEAFE',
    color: '#1E40AF',
  },
  scoreBadgeNeedsImprovement: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
  },
  scoreBadgeCritical: {
    backgroundColor: '#FEE2E2',
    color: '#991B1B',
  },

  // Dimension breakdown
  dimensionRow: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottom: '1 solid #E5E7EB',
  },
  dimensionName: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  dimensionScore: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    width: 60,
    textAlign: 'right',
  },
  dimensionWeight: {
    fontSize: 10,
    color: '#9CA3AF',
    marginLeft: 8,
  },

  // Charts
  chart: {
    width: '100%',
    height: 200,
    marginVertical: 20,
  },
  chartLarge: {
    width: '100%',
    height: 300,
    marginVertical: 24,
  },

  // Lists
  bulletList: {
    marginLeft: 20,
    marginBottom: 12,
  },
  bulletItem: {
    fontSize: 12,
    lineHeight: 1.6,
    marginBottom: 6,
    color: '#4B5563',
  },

  // Competitive benchmark
  rankBadge: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    padding: '8 16',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    marginVertical: 16,
  },
  rankNumber: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#5B7CFF',
    marginRight: 8,
  },
  rankTotal: {
    fontSize: 18,
    color: '#6B7280',
  },

  // Recommendations
  recommendationBox: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderLeft: '4 solid #5B7CFF',
    marginBottom: 12,
  },
  recommendationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#1F2937',
  },
  recommendationText: {
    fontSize: 12,
    lineHeight: 1.5,
    color: '#4B5563',
  },

  // Service roadmap
  servicePhase: {
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  servicePhaseName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#1F2937',
  },
  servicePhasePrice: {
    fontSize: 14,
    color: '#5B7CFF',
    marginBottom: 8,
  },
  servicePhaseDescription: {
    fontSize: 12,
    lineHeight: 1.5,
    color: '#6B7280',
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    fontSize: 10,
    color: '#9CA3AF',
    borderTop: '1 solid #E5E7EB',
    paddingTop: 8,
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  // Branding
  brandingAccentureSong: {
    color: '#A100FF', // Accenture Song purple
  },
  brandingGeneric: {
    color: '#5B7CFF', // Default brand blue
  },
});

/**
 * Get score badge color based on score value
 */
export function getScoreBadgeStyle(score: number) {
  if (score >= 76) return styles.scoreBadgeExcellent;
  if (score >= 51) return styles.scoreBadgeGood;
  if (score >= 26) return styles.scoreBadgeNeedsImprovement;
  return styles.scoreBadgeCritical;
}

/**
 * Get score status text
 */
export function getScoreStatus(score: number): string {
  if (score >= 76) return 'Excellent';
  if (score >= 51) return 'Good';
  if (score >= 26) return 'Needs Improvement';
  return 'Critical';
}
