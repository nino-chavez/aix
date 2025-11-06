/**
 * Query Report Generation Service
 * Generates PDF reports from individual query results
 * P0-005: Client-Facing Report Generation (Query-Based Reports)
 */

import React from 'react';
import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer';
import { format } from 'date-fns';

// Type definitions
export interface QueryReportData {
  query: {
    id: string;
    queryText: string;
    createdAt: string;
  };
  responses: Array<{
    provider: string;
    model: string;
    responseText: string;
    cost: number;
    latencyMs: number;
    tokensInput: number;
    tokensOutput: number;
    citations: Array<{
      url: string;
      domain: string;
      title: string | null;
      snippet: string | null;
      position: number;
    }>;
  }>;
  summary: {
    totalCost: number;
    totalCitations: number;
    totalProviders: number;
    avgLatency: number;
  };
}

export interface QueryReportOptions {
  branding?: {
    clientName?: string;
    preparedFor?: string;
    preparedBy?: string;
    accentColor?: string;
  };
  sections?: {
    executiveSummary?: boolean;
    queryDetails?: boolean;
    responses?: boolean;
    citations?: boolean;
    recommendations?: boolean;
  };
}

// PDF Styles
const createStyles = (accentColor = '#5B7CFF') => StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 11,
    fontFamily: 'Helvetica',
    backgroundColor: '#ffffff',
  },
  header: {
    marginBottom: 25,
    borderBottom: `2px solid ${accentColor}`,
    paddingBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: accentColor,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 10,
    color: '#666666',
    marginBottom: 2,
  },
  section: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
    borderBottom: '1px solid #e0e0e0',
    paddingBottom: 4,
  },
  text: {
    fontSize: 10,
    lineHeight: 1.5,
    color: '#333333',
    marginBottom: 6,
  },
  label: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#666666',
    marginBottom: 2,
  },
  value: {
    fontSize: 10,
    color: '#1a1a1a',
    marginBottom: 8,
  },
  providerCard: {
    marginBottom: 12,
    padding: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 3,
    border: '1px solid #e0e0e0',
  },
  providerHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 6,
  },
  citationItem: {
    marginBottom: 6,
    padding: 6,
    backgroundColor: '#ffffff',
    borderLeft: `2px solid ${accentColor}`,
    paddingLeft: 8,
  },
  citationTitle: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  citationUrl: {
    fontSize: 8,
    color: '#0066cc',
    marginBottom: 2,
  },
  citationSnippet: {
    fontSize: 8,
    color: '#666666',
    lineHeight: 1.3,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    padding: 8,
    backgroundColor: '#f0f4ff',
    borderRadius: 3,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: accentColor,
  },
  statLabel: {
    fontSize: 8,
    color: '#666666',
    marginTop: 2,
  },
  footer: {
    position: 'absolute',
    bottom: 25,
    left: 40,
    right: 40,
    fontSize: 8,
    color: '#999999',
    textAlign: 'center',
    borderTop: '1px solid #e0e0e0',
    paddingTop: 8,
  },
});

/**
 * Query Report PDF Component
 */
const QueryReportDocument = ({ data, options }: { data: QueryReportData; options: QueryReportOptions }) => {
  const styles = createStyles(options.branding?.accentColor);
  const reportDate = format(new Date(), 'MMMM d, yyyy');

  return (
    <Document>
      {/* Cover Page */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>AI Answer Intelligence Report</Text>
          <Text style={styles.subtitle}>
            {options.branding?.preparedFor ? `Prepared for: ${options.branding.preparedFor}` : ''}
          </Text>
          <Text style={styles.subtitle}>Report Date: {reportDate}</Text>
          {options.branding?.preparedBy && (
            <Text style={styles.subtitle}>Prepared by: {options.branding.preparedBy}</Text>
          )}
        </View>

        {/* Executive Summary */}
        {options.sections?.executiveSummary !== false && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Executive Summary</Text>
            <Text style={styles.text}>
              This report analyzes how multiple AI language models respond to your query, providing insights
              into AI-generated content, citation patterns, and competitive positioning.
            </Text>
            <Text style={styles.text}>
              We analyzed {data.summary.totalProviders} AI providers and collected {data.summary.totalCitations} citations
              to understand how information appears in AI-generated answers.
            </Text>
          </View>
        )}

        {/* Key Metrics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Key Metrics</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{data.summary.totalProviders}</Text>
              <Text style={styles.statLabel}>AI Models Tested</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{data.summary.totalCitations}</Text>
              <Text style={styles.statLabel}>Total Citations</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{Math.round(data.summary.avgLatency)}</Text>
              <Text style={styles.statLabel}>Avg Response (ms)</Text>
            </View>
          </View>
        </View>

        {/* Query Details */}
        {options.sections?.queryDetails !== false && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Query Analyzed</Text>
            <Text style={styles.label}>Query:</Text>
            <Text style={styles.value}>{data.query.queryText}</Text>
            <Text style={styles.label}>Analysis Date:</Text>
            <Text style={styles.value}>{format(new Date(data.query.createdAt), 'MMM d, yyyy h:mm a')}</Text>
          </View>
        )}

        <View style={styles.footer}>
          <Text>
            {options.branding?.clientName
              ? `Confidential - ${options.branding.clientName}`
              : 'AI Answer Intelligence Report'}
          </Text>
        </View>
      </Page>

      {/* Provider Response Pages */}
      {options.sections?.responses !== false && data.responses.map((response, idx) => (
        <Page key={idx} size="A4" style={styles.page}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{response.provider.toUpperCase()} Analysis</Text>

            <View style={styles.providerCard}>
              <Text style={styles.providerHeader}>{response.model}</Text>

              <View style={{ marginBottom: 8 }}>
                <Text style={styles.label}>AI Response:</Text>
                <Text style={styles.text}>{response.responseText}</Text>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, borderTop: '1px solid #e0e0e0', paddingTop: 6 }}>
                <View>
                  <Text style={styles.label}>Response Time:</Text>
                  <Text style={styles.value}>{response.latencyMs}ms</Text>
                </View>
                <View>
                  <Text style={styles.label}>Tokens Used:</Text>
                  <Text style={styles.value}>{response.tokensInput + response.tokensOutput}</Text>
                </View>
                <View>
                  <Text style={styles.label}>Cost:</Text>
                  <Text style={styles.value}>${response.cost.toFixed(4)}</Text>
                </View>
              </View>
            </View>

            {/* Citations */}
            {options.sections?.citations !== false && response.citations.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.label}>Sources Cited ({response.citations.length}):</Text>
                {response.citations.map((citation, citIdx) => (
                  <View key={citIdx} style={styles.citationItem}>
                    {citation.title && (
                      <Text style={styles.citationTitle}>
                        [{citation.position}] {citation.title}
                      </Text>
                    )}
                    <Text style={styles.citationUrl}>{citation.url}</Text>
                    {citation.snippet && (
                      <Text style={styles.citationSnippet}>{citation.snippet}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.footer}>
            <Text>
              {options.branding?.clientName
                ? `Confidential - ${options.branding.clientName}`
                : 'AI Answer Intelligence Report'}
            </Text>
          </View>
        </Page>
      ))}

      {/* Recommendations */}
      {options.sections?.recommendations !== false && (
        <Page size="A4" style={styles.page}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Strategic Recommendations</Text>
            <Text style={styles.text}>
              Based on this AI answer analysis, we recommend:
            </Text>

            <View style={{ marginTop: 8 }}>
              <Text style={styles.text}>
                • <Text style={{ fontWeight: 'bold' }}>Content Optimization:</Text> Structure content to be
                easily discoverable and citable by AI models.
              </Text>
              <Text style={styles.text}>
                • <Text style={{ fontWeight: 'bold' }}>Citation Monitoring:</Text> Track which sources AI
                models cite to understand competitive positioning.
              </Text>
              <Text style={styles.text}>
                • <Text style={{ fontWeight: 'bold' }}>Continuous Testing:</Text> Regularly analyze AI
                responses to monitor changes in brand visibility.
              </Text>
            </View>
          </View>

          <View style={styles.footer}>
            <Text>
              {options.branding?.clientName
                ? `Confidential - ${options.branding.clientName}`
                : 'AI Answer Intelligence Report'}
            </Text>
          </View>
        </Page>
      )}
    </Document>
  );
};

/**
 * Generate PDF report from query data
 */
export async function generateQueryReport(
  data: QueryReportData,
  options: QueryReportOptions = {}
): Promise<Blob> {
  try {
    const defaultOptions: QueryReportOptions = {
      sections: {
        executiveSummary: true,
        queryDetails: true,
        responses: true,
        citations: true,
        recommendations: true,
      },
    };

    const mergedOptions = {
      ...defaultOptions,
      ...options,
      sections: {
        ...defaultOptions.sections,
        ...options.sections,
      },
    };

    const blob = await pdf(<QueryReportDocument data={data} options={mergedOptions} />).toBlob();
    return blob;
  } catch (error) {
    console.error('Query report generation error:', error);
    throw new Error('Failed to generate query report');
  }
}

/**
 * Generate filename for query report
 */
export function generateQueryReportFilename(queryId: string, clientName?: string): string {
  const date = format(new Date(), 'yyyy-MM-dd');
  const client = clientName ? `-${clientName.replace(/\s+/g, '-').toLowerCase()}` : '';
  return `query-report-${queryId.slice(0, 8)}${client}-${date}.pdf`;
}
