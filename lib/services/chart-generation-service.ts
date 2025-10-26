/**
 * Chart Generation Service
 * Phase 6: White-Label Reporting
 *
 * Generates chart images for PDF reports using Chart.js (server-side)
 */

import { ChartJSNodeCanvas } from 'chartjs-node-canvas';
import type { ChartConfiguration } from 'chart.js';

interface GenerateChartsOptions {
  aeoScore: {
    overall: number;
    visibility: number;
    contentReadiness: number;
    dataQuality: number;
    aiOptimization: number;
  };
  competitiveBenchmark: {
    client: { name: string; score: number };
    competitors: Array<{ name: string; score: number }>;
  };
  accentColor?: string;
}

interface GeneratedCharts {
  gaugeChart: string;
  dimensionChart: string;
  competitiveChart: string;
}

/**
 * Get color based on AEO score
 */
function getScoreColor(score: number): string {
  if (score >= 76) return '#10B981'; // Green (Excellent)
  if (score >= 51) return '#5B7CFF'; // Blue (Good)
  if (score >= 26) return '#F59E0B'; // Orange (Needs Improvement)
  return '#EF4444'; // Red (Critical)
}

/**
 * Generate all chart images for PDF report
 */
export async function generateCharts(
  options: GenerateChartsOptions
): Promise<GeneratedCharts> {
  const accentColor = options.accentColor || '#5B7CFF';

  // Initialize chart renderer
  const chartRenderer = new ChartJSNodeCanvas({
    width: 800,
    height: 400,
    backgroundColour: 'white',
  });

  // Generate gauge chart (overall score)
  const gaugeChartBuffer = await generateGaugeChart(
    chartRenderer,
    options.aeoScore.overall
  );

  // Generate dimension breakdown chart
  const dimensionChartBuffer = await generateDimensionChart(
    chartRenderer,
    options.aeoScore
  );

  // Generate competitive benchmark chart
  const competitiveChartBuffer = await generateCompetitiveChart(
    chartRenderer,
    options.competitiveBenchmark,
    accentColor
  );

  return {
    gaugeChart: `data:image/png;base64,${gaugeChartBuffer.toString('base64')}`,
    dimensionChart: `data:image/png;base64,${dimensionChartBuffer.toString('base64')}`,
    competitiveChart: `data:image/png;base64,${competitiveChartBuffer.toString('base64')}`,
  };
}

/**
 * Generate gauge chart for overall AEO score
 */
async function generateGaugeChart(
  renderer: ChartJSNodeCanvas,
  overallScore: number
): Promise<Buffer> {
  const config: any = {
    type: 'doughnut',
    data: {
      datasets: [
        {
          data: [overallScore, 100 - overallScore],
          backgroundColor: [getScoreColor(overallScore), '#E5E7EB'],
          borderWidth: 0,
        },
      ],
    },
    options: {
      rotation: -90,
      circumference: 180,
      cutout: '70%',
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
      },
    },
  };

  return renderer.renderToBuffer(config);
}

/**
 * Generate dimension breakdown bar chart
 */
async function generateDimensionChart(
  renderer: ChartJSNodeCanvas,
  aeoScore: GenerateChartsOptions['aeoScore']
): Promise<Buffer> {
  const config: ChartConfiguration = {
    type: 'bar',
    data: {
      labels: [
        'Visibility (30%)',
        'Content Readiness (25%)',
        'Data Quality (25%)',
        'AI Optimization (20%)',
      ],
      datasets: [
        {
          data: [
            aeoScore.visibility,
            aeoScore.contentReadiness,
            aeoScore.dataQuality,
            aeoScore.aiOptimization,
          ],
          backgroundColor: [
            getScoreColor(aeoScore.visibility),
            getScoreColor(aeoScore.contentReadiness),
            getScoreColor(aeoScore.dataQuality),
            getScoreColor(aeoScore.aiOptimization),
          ],
          borderWidth: 0,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      scales: {
        x: {
          min: 0,
          max: 100,
          grid: {
            color: '#E5E7EB',
          },
        },
        y: {
          grid: {
            display: false,
          },
        },
      },
      plugins: {
        legend: { display: false },
      },
    },
  };

  return renderer.renderToBuffer(config);
}

/**
 * Generate competitive benchmark bar chart
 */
async function generateCompetitiveChart(
  renderer: ChartJSNodeCanvas,
  competitiveBenchmark: GenerateChartsOptions['competitiveBenchmark'],
  accentColor: string
): Promise<Buffer> {
  // Combine client and competitors, then sort by score
  const allBrands = [
    competitiveBenchmark.client,
    ...competitiveBenchmark.competitors,
  ].sort((a, b) => b.score - a.score);

  const config: ChartConfiguration = {
    type: 'bar',
    data: {
      labels: allBrands.map((b) => b.name),
      datasets: [
        {
          data: allBrands.map((b) => b.score),
          backgroundColor: allBrands.map((b) =>
            b.name === competitiveBenchmark.client.name ? accentColor : '#9CA3AF'
          ),
          borderWidth: 0,
        },
      ],
    },
    options: {
      scales: {
        y: {
          min: 0,
          max: 100,
          grid: {
            color: '#E5E7EB',
          },
        },
        x: {
          grid: {
            display: false,
          },
        },
      },
      plugins: {
        legend: { display: false },
      },
    },
  };

  return renderer.renderToBuffer(config);
}

/**
 * Generate single chart (helper for testing)
 */
export async function generateSingleChart(
  chartType: 'gauge' | 'dimension' | 'competitive',
  options: GenerateChartsOptions
): Promise<string> {
  const chartRenderer = new ChartJSNodeCanvas({
    width: 800,
    height: 400,
    backgroundColour: 'white',
  });

  let buffer: Buffer;

  switch (chartType) {
    case 'gauge':
      buffer = await generateGaugeChart(chartRenderer, options.aeoScore.overall);
      break;
    case 'dimension':
      buffer = await generateDimensionChart(
        chartRenderer,
        options.aeoScore
      );
      break;
    case 'competitive':
      buffer = await generateCompetitiveChart(
        chartRenderer,
        options.competitiveBenchmark,
        options.accentColor || '#5B7CFF'
      );
      break;
  }

  return `data:image/png;base64,${buffer.toString('base64')}`;
}
