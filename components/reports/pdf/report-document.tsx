/**
 * Assessment Report PDF Document
 * Phase 6: White-Label Reporting
 *
 * Main React-PDF document component that assembles all pages
 */

import React from 'react';
import { Document, Page, Text, View, Image } from '@react-pdf/renderer';
import { styles, getScoreBadgeStyle, getScoreStatus } from './styles';
import type { ReportData } from '@/types/report';

interface ReportDocumentProps extends ReportData {}

export function AssessmentReportDocument(props: ReportDocumentProps) {
  const {
    clientName,
    clientLogo,
    consultantName,
    assessmentDate,
    aeoScore,
    competitiveBenchmark,
    charts,
    customExecutiveSummary,
    customRecommendations,
    brandingTemplate,
  } = props;

  const scoreStatus = getScoreStatus(aeoScore.overall);
  const scoreBadgeStyle = getScoreBadgeStyle(aeoScore.overall);

  return (
    <Document>
      {/* Page 1: Cover Page */}
      <Page style={styles.page}>
        <View style={styles.coverPage}>
          {clientLogo && <Image src={clientLogo} style={styles.coverLogo} />}
          <Text style={styles.coverTitle}>AI Answer Intelligence Assessment</Text>
          <Text style={styles.coverSubtitle}>{clientName}</Text>
          <Text style={styles.bodySmall}>{assessmentDate}</Text>
          <Text style={styles.bodySmall}>Prepared by: {consultantName}</Text>
          {brandingTemplate === 'accenture-song' && (
            <Text style={[styles.bodySmall, { marginTop: 40 }]}>
              Powered by Accenture Song
            </Text>
          )}
        </View>
      </Page>

      {/* Page 2: Executive Summary */}
      <Page style={styles.page}>
        <Text style={styles.heading2}>Executive Summary</Text>

        {/* Overall Score */}
        <View style={styles.scoreContainer}>
          <Text style={styles.scoreValue}>{aeoScore.overall}</Text>
          <Text style={styles.scoreLabel}>AEO Readiness Score</Text>
          <View style={[styles.scoreBadge, scoreBadgeStyle]}>
            <Text>{scoreStatus}</Text>
          </View>
        </View>

        {/* Competitive Rank */}
        <View style={styles.rankBadge}>
          <Text style={styles.rankNumber}>#{competitiveBenchmark.rank}</Text>
          <Text style={styles.rankTotal}>
            of {competitiveBenchmark.total} brands analyzed
          </Text>
        </View>

        {/* Custom or Default Summary */}
        <Text style={styles.heading3}>Summary</Text>
        <Text style={styles.body}>
          {customExecutiveSummary ||
            `Your organization achieved an AEO Readiness Score of ${aeoScore.overall}/100, placing you #${competitiveBenchmark.rank} among ${competitiveBenchmark.total} analyzed brands. This assessment evaluated your brand's visibility, content readiness, data quality, and AI optimization across multiple AI platforms including Claude, GPT-4, Gemini, and Perplexity.`}
        </Text>
      </Page>

      {/* Page 3: Overall AEO Readiness Score */}
      <Page style={styles.page}>
        <Text style={styles.heading2}>Overall AEO Readiness Score</Text>

        {/* Gauge Chart */}
        {charts.gaugeChart && (
          <Image src={charts.gaugeChart} style={styles.chartLarge} />
        )}

        {/* Score Breakdown */}
        <Text style={styles.heading3}>Score Breakdown</Text>
        <View>
          <View style={styles.dimensionRow}>
            <Text style={styles.dimensionName}>
              Visibility
              <Text style={styles.dimensionWeight}>(30% weight)</Text>
            </Text>
            <Text style={styles.dimensionScore}>{aeoScore.visibility}/100</Text>
          </View>
          <View style={styles.dimensionRow}>
            <Text style={styles.dimensionName}>
              Content Readiness
              <Text style={styles.dimensionWeight}>(25% weight)</Text>
            </Text>
            <Text style={styles.dimensionScore}>{aeoScore.contentReadiness}/100</Text>
          </View>
          <View style={styles.dimensionRow}>
            <Text style={styles.dimensionName}>
              Data Quality
              <Text style={styles.dimensionWeight}>(25% weight)</Text>
            </Text>
            <Text style={styles.dimensionScore}>{aeoScore.dataQuality}/100</Text>
          </View>
          <View style={styles.dimensionRow}>
            <Text style={styles.dimensionName}>
              AI Optimization
              <Text style={styles.dimensionWeight}>(20% weight)</Text>
            </Text>
            <Text style={styles.dimensionScore}>{aeoScore.aiOptimization}/100</Text>
          </View>
        </View>
      </Page>

      {/* Page 4: Competitive Benchmark */}
      <Page style={styles.page}>
        <Text style={styles.heading2}>Competitive Benchmark</Text>

        <Text style={styles.body}>
          Your organization ranks #{competitiveBenchmark.rank} out of{' '}
          {competitiveBenchmark.total} analyzed brands in the AI answer ecosystem.
        </Text>

        {/* Competitive Chart */}
        {charts.competitiveChart && (
          <Image src={charts.competitiveChart} style={styles.chartLarge} />
        )}

        {/* Competitor List */}
        <Text style={styles.heading3}>Top Competitors</Text>
        <View style={styles.bulletList}>
          {competitiveBenchmark.competitors.map((comp, idx) => (
            <Text key={idx} style={styles.bulletItem}>
              {idx + 1}. {comp.name} - Score: {comp.score}/100
            </Text>
          ))}
        </View>
      </Page>

      {/* Page 5: Dimension Deep Dive - Visibility */}
      <Page style={styles.page}>
        <Text style={styles.heading2}>Dimension Deep Dive: Visibility</Text>

        <View style={styles.scoreContainer}>
          <Text style={styles.scoreValue}>{aeoScore.visibility}</Text>
          <Text style={styles.scoreLabel}>Visibility Score (30% weight)</Text>
        </View>

        <Text style={styles.heading3}>What This Measures</Text>
        <Text style={styles.body}>
          Visibility measures how often your brand appears in AI-generated answers across
          Claude, GPT-4, Gemini, and Perplexity. It evaluates citation rate, mention frequency,
          and platform coverage.
        </Text>

        <Text style={styles.heading3}>Recommendations</Text>
        <View style={styles.recommendationBox}>
          <Text style={styles.recommendationTitle}>Increase Citation Rate</Text>
          <Text style={styles.recommendationText}>
            Optimize your content for AI crawlers by implementing structured data, improving
            content quality, and building authoritative backlinks.
          </Text>
        </View>
        <View style={styles.recommendationBox}>
          <Text style={styles.recommendationTitle}>Expand Platform Coverage</Text>
          <Text style={styles.recommendationText}>
            Ensure your brand is discoverable across all major AI platforms by diversifying
            your content distribution and citation sources.
          </Text>
        </View>
      </Page>

      {/* Page 6: Service Roadmap */}
      <Page style={styles.page}>
        <Text style={styles.heading2}>Recommended Service Roadmap</Text>

        <Text style={styles.body}>
          Based on your assessment results, we recommend the following service phases to
          improve your AEO readiness and competitive position:
        </Text>

        <View style={styles.servicePhase}>
          <Text style={styles.servicePhaseName}>Phase 1: Strategy Development</Text>
          <Text style={styles.servicePhasePrice}>Investment: $50,000 - $200,000</Text>
          <Text style={styles.servicePhaseDescription}>
            Develop comprehensive AEO strategy, content roadmap, and technical requirements.
            Timeline: 4-6 weeks.
          </Text>
        </View>

        <View style={styles.servicePhase}>
          <Text style={styles.servicePhaseName}>Phase 2: Content Production</Text>
          <Text style={styles.servicePhasePrice}>Investment: $100,000 - $300,000</Text>
          <Text style={styles.servicePhaseDescription}>
            Create AI-optimized content, implement structured data, and build authoritative
            citation network. Timeline: 8-12 weeks.
          </Text>
        </View>

        <View style={styles.servicePhase}>
          <Text style={styles.servicePhaseName}>Phase 3: Technical Implementation</Text>
          <Text style={styles.servicePhasePrice}>Investment: $75,000 - $150,000</Text>
          <Text style={styles.servicePhaseDescription}>
            Implement technical optimizations, Schema.org markup, and AI crawler enhancements.
            Timeline: 6-8 weeks.
          </Text>
        </View>

        <View style={styles.servicePhase}>
          <Text style={styles.servicePhaseName}>Phase 4: Optimization & Monitoring</Text>
          <Text style={styles.servicePhasePrice}>
            Investment: $150,000 - $500,000/year
          </Text>
          <Text style={styles.servicePhaseDescription}>
            Ongoing monitoring, competitive tracking, content optimization, and performance
            reporting. Continuous improvement.
          </Text>
        </View>

        {customRecommendations && (
          <>
            <Text style={styles.heading3}>Custom Recommendations</Text>
            <Text style={styles.body}>{customRecommendations}</Text>
          </>
        )}
      </Page>

      {/* Footer on all pages except cover */}
      <Page style={styles.page}>
        <View style={styles.footer}>
          <Text>
            AI Answer Intelligence Assessment | {clientName} | {assessmentDate}
          </Text>
          <Text render={({ pageNumber }) => `Page ${pageNumber}`} fixed />
        </View>
      </Page>
    </Document>
  );
}
