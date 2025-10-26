# Phase 6: White-Label Reporting - Gate 1 Specification

**Date:** 2025-10-26
**Status:** 🟡 AWAITING APPROVAL
**Phase:** 6 of 11
**Timeline:** 2-3 weeks
**Criticality:** 🔴 CRITICAL - Blocks professional consultant assessments

---

## Executive Summary

**Problem:** Consultants cannot deliver professional, branded assessment reports to clients. The platform has all the data (AEO scores, competitive benchmarks, gap analysis) but no way to package it into a presentation-ready format.

**Solution:** Build a white-label PDF report generator that transforms assessment data into an 11-page professional report with Accenture Song branding, charts, insights, and recommendations.

**Impact:**
- ✅ Enables $75k-$150k Starter assessments
- ✅ Unblocks $250k-$500k Growth engagements
- ✅ Provides proof-of-value for $750k-$1.45M Enterprise deals
- ✅ Creates tangible deliverable for client presentations
- ✅ Competitive advantage (Profound AI doesn't offer white-label reporting)

---

## Strategic Alignment

### Business Model Compliance ✅

**Internal Consulting Platform:**
- Report is consultant-mediated (not client self-service)
- Consultant generates report and presents to client
- Report positions consultant as expert interpreter

**Service Generation Engine:**
- Report identifies $100k-$300k service opportunities
- Recommendations section links to service delivery phases
- ROI projections justify engagement investment

**AEO Readiness Score Framework:**
- Report centers on 0-100 AEO score with 4 dimensions
- Competitive benchmark (#X of N brands)
- Gap analysis shows distance from industry leaders

**Consultant Workflow:**
- Consultant completes assessment (already built)
- Consultant generates white-label PDF report (THIS FEATURE)
- Consultant presents report to client
- Client approves service engagement

### Roadmap Compliance ✅

**Phase Dependencies:**
- ✅ Phase 1-5 complete (assessment, benchmarking, scoring, UI, API)
- ✅ All assessment data available in database
- ✅ No blockers for implementation

**Phase Scope:**
- ✅ Within Phase 6 scope (white-label reporting)
- ✅ Not implementing future phases early
- ✅ Focused on single critical feature

---

## Feature Specification

### 1. Report Template Structure

**11-Page Professional Report:**

1. **Cover Page**
   - Client company name and logo (uploaded by consultant)
   - Report title: "AI Answer Intelligence Assessment"
   - Accenture Song branding
   - Assessment date
   - Consultant name

2. **Executive Summary** (1 page)
   - Overall AEO Readiness Score (large metric: 0-100)
   - Status badge (Critical/Needs Improvement/Good/Excellent)
   - Competitive rank (#X of N brands)
   - Top 3 strengths
   - Top 3 opportunities

3. **Methodology** (1 page)
   - Assessment approach
   - LLMs evaluated (Claude, GPT-4, Gemini, Perplexity)
   - Query methodology
   - Scoring framework (4 dimensions with weights)

4. **Overall AEO Readiness Score** (1 page)
   - Large score visualization (0-100 gauge chart)
   - Score breakdown by dimension:
     - Visibility: X/100 (30% weight)
     - Content Readiness: X/100 (25% weight)
     - Data Quality: X/100 (25% weight)
     - AI Optimization: X/100 (20% weight)
   - Score interpretation

5. **Competitive Benchmark** (1 page)
   - Bar chart: Client vs. top 5 competitors
   - Market positioning (#X of N)
   - Gap analysis (points behind leader)
   - Industry average comparison

6. **Dimension Deep Dive: Visibility** (1 page)
   - Score: X/100
   - What it measures
   - Key findings:
     - Mention rate across LLMs
     - Position in AI answers
     - Brand recall strength
   - Recommendations (3-5 bullet points)

7. **Dimension Deep Dive: Content Readiness** (1 page)
   - Score: X/100
   - What it measures
   - Key findings:
     - Content quality assessment
     - Topic coverage gaps
     - Crawlability issues
   - Recommendations (3-5 bullet points)

8. **Dimension Deep Dive: Data Quality** (1 page)
   - Score: X/100
   - What it measures
   - Key findings:
     - Structured data implementation
     - Data accuracy
     - Schema completeness
   - Recommendations (3-5 bullet points)

9. **Dimension Deep Dive: AI Optimization** (1 page)
   - Score: X/100
   - What it measures
   - Key findings:
     - AI-specific optimization
     - Prompt engineering opportunities
     - LLM preference signals
   - Recommendations (3-5 bullet points)

10. **Service Roadmap** (1 page)
    - Recommended service phases:
      - Phase 1: Strategy ($50k-$200k)
      - Phase 2: Content Production ($100k-$300k)
      - Phase 3: Technical Implementation ($75k-$150k)
      - Phase 4: Optimization Retainer ($150k-$500k/year)
    - Timeline (12-18 months)
    - Expected ROI (revenue attribution model)

11. **Appendix** (1 page)
    - Query sample (5-10 queries tested)
    - LLM response examples
    - Data sources
    - Contact information

### 2. Report Customization Options

**Consultant Controls:**
- Upload client logo (PNG/JPG, max 500KB)
- Set client company name
- Add custom executive summary (override auto-generated)
- Add custom recommendations (append to auto-generated)
- Select competitors to include in benchmark (top 5 from assessment)
- Choose report accent color (from brand palette)
- Add consultant contact information

**Template Options:**
- Accenture Song branding (default)
- Generic white-label branding (no Accenture marks)
- Custom branding (client uploads consultant firm logo)

### 3. Chart Visualizations

**Charts to Generate:**

1. **AEO Score Gauge** (overall score)
   - 0-100 semi-circular gauge
   - Color-coded zones:
     - 0-25: Red (Critical)
     - 26-50: Orange (Needs Improvement)
     - 51-75: Blue (Good)
     - 76-100: Green (Excellent)
   - Needle pointing to score
   - Status label below

2. **Dimension Breakdown Bar Chart**
   - 4 horizontal bars (one per dimension)
   - Weighted scores (0-100)
   - Color-coded by performance
   - Weight percentage labels (30%, 25%, 25%, 20%)

3. **Competitive Benchmark Bar Chart**
   - Vertical bars (client + top 5 competitors)
   - Client bar highlighted (accent color)
   - Sorted by score (highest to lowest)
   - Score labels on top of bars
   - Client rank annotation (#X of N)

4. **Dimension Radar Chart** (optional)
   - 4-point radar (Visibility, Content, Data, AI Opt)
   - Client score (filled)
   - Industry average (dotted line)
   - Top competitor (dashed line)

### 4. Technical Implementation

**PDF Generation Library:**
```typescript
// Use React-PDF for component-based PDF generation
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer';
import { pdf } from '@react-pdf/renderer';

// Why React-PDF:
// - Component-based (reuse existing React skills)
// - Type-safe with TypeScript
// - Supports charts (via base64 images)
// - Flexbox layout (familiar to Tailwind users)
// - 100% server-side (works in Next.js API routes)
```

**Chart Generation:**
```typescript
// Use Chart.js with node-canvas for server-side chart rendering
import { ChartJSNodeCanvas } from 'chartjs-node-canvas';

const chartJSNodeCanvas = new ChartJSNodeCanvas({
  width: 800,
  height: 400
});

// Generate chart as base64 image
const gaugeChartImage = await chartJSNodeCanvas.renderToBuffer({
  type: 'doughnut',
  data: { /* ... */ },
  options: { /* ... */ }
});

// Embed in PDF
<Image src={gaugeChartImage.toString('base64')} />
```

**File Structure:**
```
lib/
  services/
    report-generation-service.ts   # Main service (generates PDF)
    chart-generation-service.ts    # Chart rendering

components/
  reports/
    pdf/
      report-document.tsx           # React-PDF Document wrapper
      cover-page.tsx                # Page 1
      executive-summary.tsx         # Page 2
      methodology.tsx               # Page 3
      overall-score.tsx             # Page 4
      competitive-benchmark.tsx     # Page 5
      dimension-visibility.tsx      # Page 6
      dimension-content.tsx         # Page 7
      dimension-data.tsx            # Page 8
      dimension-ai-opt.tsx          # Page 9
      service-roadmap.tsx           # Page 10
      appendix.tsx                  # Page 11
      styles.ts                     # PDF StyleSheet

app/
  api/
    reports/
      [assessmentId]/
        generate/
          route.ts                  # POST - Generate PDF
        download/
          route.ts                  # GET - Download PDF (cached)

types/
  report.ts                         # Report data types
```

**API Endpoint:**
```typescript
// POST /api/reports/[assessmentId]/generate
// Generate and return PDF as download

import { NextRequest, NextResponse } from 'next/server';
import { generateAssessmentReport } from '@/lib/services/report-generation-service';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ assessmentId: string }> }
) {
  const { assessmentId } = await params;
  const body = await request.json();

  const {
    organizationId,
    clientName,
    clientLogo,           // Base64 encoded image
    consultantName,
    customExecutiveSummary,
    customRecommendations,
    brandingTemplate,     // 'accenture-song' | 'generic' | 'custom'
    accentColor,
    competitorIds,        // Top 5 competitor IDs to include
  } = body;

  // Validate required fields
  if (!organizationId || !assessmentId) {
    return NextResponse.json(
      { error: 'organizationId and assessmentId are required' },
      { status: 400 }
    );
  }

  // Generate PDF
  const pdfBuffer = await generateAssessmentReport({
    assessmentId,
    organizationId,
    clientName,
    clientLogo,
    consultantName,
    customExecutiveSummary,
    customRecommendations,
    brandingTemplate,
    accentColor,
    competitorIds,
  });

  // Return PDF as download
  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="aeo-assessment-${clientName.replace(/\s+/g, '-').toLowerCase()}.pdf"`,
      'Content-Length': pdfBuffer.length.toString(),
    },
  });
}
```

**Report Generation Service:**
```typescript
// lib/services/report-generation-service.ts

import { pdf } from '@react-pdf/renderer';
import { AssessmentReportDocument } from '@/components/reports/pdf/report-document';
import { generateCharts } from './chart-generation-service';
import { createServerSupabaseClient } from '@/lib/database/server';

interface GenerateReportOptions {
  assessmentId: string;
  organizationId: string;
  clientName?: string;
  clientLogo?: string;
  consultantName?: string;
  customExecutiveSummary?: string;
  customRecommendations?: string;
  brandingTemplate?: 'accenture-song' | 'generic' | 'custom';
  accentColor?: string;
  competitorIds?: string[];
}

export async function generateAssessmentReport(
  options: GenerateReportOptions
): Promise<Buffer> {
  const supabase = createServerSupabaseClient();

  // 1. Fetch assessment data
  const { data: assessment, error } = await supabase
    .from('assessments')
    .select(`
      *,
      aeo_scores (*),
      competitive_benchmarks (*)
    `)
    .eq('id', options.assessmentId)
    .eq('organization_id', options.organizationId)
    .single();

  if (error || !assessment) {
    throw new Error('Assessment not found');
  }

  // 2. Generate charts as base64 images
  const charts = await generateCharts({
    aeoScore: assessment.aeo_scores,
    competitiveBenchmark: assessment.competitive_benchmarks,
    accentColor: options.accentColor || '#5B7CFF',
  });

  // 3. Prepare report data
  const reportData = {
    clientName: options.clientName || 'Client Company',
    clientLogo: options.clientLogo,
    consultantName: options.consultantName || 'Consultant',
    assessmentDate: new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    aeoScore: assessment.aeo_scores,
    competitiveBenchmark: assessment.competitive_benchmarks,
    charts,
    customExecutiveSummary: options.customExecutiveSummary,
    customRecommendations: options.customRecommendations,
    brandingTemplate: options.brandingTemplate || 'accenture-song',
  };

  // 4. Generate PDF
  const pdfDoc = <AssessmentReportDocument {...reportData} />;
  const pdfBuffer = await pdf(pdfDoc).toBuffer();

  return pdfBuffer;
}
```

**Chart Generation Service:**
```typescript
// lib/services/chart-generation-service.ts

import { ChartJSNodeCanvas } from 'chartjs-node-canvas';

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
  accentColor: string;
}

export async function generateCharts(
  options: GenerateChartsOptions
): Promise<{
  gaugeChart: string;
  dimensionChart: string;
  competitiveChart: string;
}> {
  const chartRenderer = new ChartJSNodeCanvas({
    width: 800,
    height: 400,
    backgroundColour: 'white',
  });

  // 1. Gauge Chart (Overall Score)
  const gaugeChartBuffer = await chartRenderer.renderToBuffer({
    type: 'doughnut',
    data: {
      datasets: [{
        data: [options.aeoScore.overall, 100 - options.aeoScore.overall],
        backgroundColor: [
          options.aeoScore.overall >= 76 ? '#10B981' :   // Green (Excellent)
          options.aeoScore.overall >= 51 ? '#5B7CFF' :   // Blue (Good)
          options.aeoScore.overall >= 26 ? '#F59E0B' :   // Orange (Needs Improvement)
          '#EF4444'                                       // Red (Critical)
        , '#E5E7EB'],
        borderWidth: 0,
      }],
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
  });

  // 2. Dimension Breakdown Chart
  const dimensionChartBuffer = await chartRenderer.renderToBuffer({
    type: 'bar',
    data: {
      labels: [
        'Visibility (30%)',
        'Content Readiness (25%)',
        'Data Quality (25%)',
        'AI Optimization (20%)',
      ],
      datasets: [{
        data: [
          options.aeoScore.visibility,
          options.aeoScore.contentReadiness,
          options.aeoScore.dataQuality,
          options.aeoScore.aiOptimization,
        ],
        backgroundColor: options.accentColor,
      }],
    },
    options: {
      indexAxis: 'y',
      scales: {
        x: { min: 0, max: 100 },
      },
      plugins: {
        legend: { display: false },
      },
    },
  });

  // 3. Competitive Benchmark Chart
  const allBrands = [
    options.competitiveBenchmark.client,
    ...options.competitiveBenchmark.competitors,
  ].sort((a, b) => b.score - a.score);

  const competitiveChartBuffer = await chartRenderer.renderToBuffer({
    type: 'bar',
    data: {
      labels: allBrands.map(b => b.name),
      datasets: [{
        data: allBrands.map(b => b.score),
        backgroundColor: allBrands.map(b =>
          b.name === options.competitiveBenchmark.client.name
            ? options.accentColor
            : '#9CA3AF'
        ),
      }],
    },
    options: {
      scales: {
        y: { min: 0, max: 100 },
      },
      plugins: {
        legend: { display: false },
      },
    },
  });

  return {
    gaugeChart: `data:image/png;base64,${gaugeChartBuffer.toString('base64')}`,
    dimensionChart: `data:image/png;base64,${dimensionChartBuffer.toString('base64')}`,
    competitiveChart: `data:image/png;base64,${competitiveChartBuffer.toString('base64')}`,
  };
}
```

**React-PDF Document Component:**
```typescript
// components/reports/pdf/report-document.tsx

import React from 'react';
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer';
import { CoverPage } from './cover-page';
import { ExecutiveSummary } from './executive-summary';
import { Methodology } from './methodology';
// ... other page imports

interface ReportDocumentProps {
  clientName: string;
  clientLogo?: string;
  consultantName: string;
  assessmentDate: string;
  aeoScore: any;
  competitiveBenchmark: any;
  charts: {
    gaugeChart: string;
    dimensionChart: string;
    competitiveChart: string;
  };
  customExecutiveSummary?: string;
  customRecommendations?: string;
  brandingTemplate: 'accenture-song' | 'generic' | 'custom';
}

export function AssessmentReportDocument(props: ReportDocumentProps) {
  return (
    <Document>
      <CoverPage {...props} />
      <ExecutiveSummary {...props} />
      <Methodology {...props} />
      <Page>
        <View style={styles.page}>
          <Text style={styles.heading}>Overall AEO Readiness Score</Text>
          <Image src={props.charts.gaugeChart} style={styles.chart} />
          <View style={styles.scoreBreakdown}>
            <Text>Visibility: {props.aeoScore.visibility}/100 (30% weight)</Text>
            <Text>Content Readiness: {props.aeoScore.contentReadiness}/100 (25% weight)</Text>
            <Text>Data Quality: {props.aeoScore.dataQuality}/100 (25% weight)</Text>
            <Text>AI Optimization: {props.aeoScore.aiOptimization}/100 (20% weight)</Text>
          </View>
        </View>
      </Page>
      {/* ... other pages */}
    </Document>
  );
}

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
  },
  heading: {
    fontSize: 24,
    marginBottom: 20,
    color: '#1F2937',
  },
  chart: {
    width: 400,
    height: 200,
    marginVertical: 20,
  },
  scoreBreakdown: {
    marginTop: 20,
    fontSize: 12,
  },
});
```

### 5. UI Integration

**Report Generation Button:**
```typescript
// Add to app/(auth)/assessments/[id]/page.tsx

<Button
  onClick={async () => {
    setGenerating(true);
    try {
      const response = await fetch(`/api/reports/${assessmentId}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId,
          clientName: 'Acme Corp',
          consultantName: 'Jane Smith',
          brandingTemplate: 'accenture-song',
        }),
      });

      if (!response.ok) throw new Error('Failed to generate report');

      // Download PDF
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aeo-assessment-${clientName}.pdf`;
      a.click();
    } catch (error) {
      console.error('Report generation failed:', error);
      alert('Failed to generate report. Please try again.');
    } finally {
      setGenerating(false);
    }
  }}
  disabled={generating}
>
  {generating ? 'Generating Report...' : 'Generate PDF Report'}
</Button>
```

**Report Customization Modal:**
```typescript
// components/reports/report-customization-modal.tsx

interface ReportCustomizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  assessmentId: string;
  organizationId: string;
}

export function ReportCustomizationModal(props: ReportCustomizationModalProps) {
  const [clientName, setClientName] = useState('');
  const [clientLogo, setClientLogo] = useState<string | null>(null);
  const [consultantName, setConsultantName] = useState('');
  const [brandingTemplate, setBrandingTemplate] = useState<'accenture-song' | 'generic' | 'custom'>('accenture-song');

  const handleGenerate = async () => {
    const response = await fetch(`/api/reports/${props.assessmentId}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        organizationId: props.organizationId,
        clientName,
        clientLogo,
        consultantName,
        brandingTemplate,
      }),
    });

    // Download PDF...
  };

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Customize Report</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Client Company Name</Label>
            <Input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Acme Corporation"
            />
          </div>

          <div>
            <Label>Client Logo</Label>
            <Input
              type="file"
              accept="image/png,image/jpeg"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = () => setClientLogo(reader.result as string);
                  reader.readAsDataURL(file);
                }
              }}
            />
          </div>

          <div>
            <Label>Consultant Name</Label>
            <Input
              value={consultantName}
              onChange={(e) => setConsultantName(e.target.value)}
              placeholder="Jane Smith"
            />
          </div>

          <div>
            <Label>Branding Template</Label>
            <Select value={brandingTemplate} onValueChange={(val) => setBrandingTemplate(val as any)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="accenture-song">Accenture Song</SelectItem>
                <SelectItem value="generic">Generic White-Label</SelectItem>
                <SelectItem value="custom">Custom Branding</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={props.onClose}>Cancel</Button>
          <Button onClick={handleGenerate}>Generate Report</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

---

## Dependencies

### NPM Packages to Install

```bash
npm install @react-pdf/renderer
npm install chartjs-node-canvas chart.js
npm install canvas  # Required for chartjs-node-canvas
```

**Package Details:**
- **@react-pdf/renderer** (^3.1.14): React component-based PDF generation
- **chartjs-node-canvas** (^4.1.6): Server-side Chart.js rendering
- **chart.js** (^4.4.0): Chart library (peer dependency)
- **canvas** (^2.11.2): Node.js canvas implementation (native dependency)

### Environment Variables

No new environment variables required. Uses existing:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Supabase connection for assessment data

---

## Files to Create/Modify

### New Files (20 files)

**Services:**
1. `lib/services/report-generation-service.ts` (~200 lines)
2. `lib/services/chart-generation-service.ts` (~150 lines)

**Types:**
3. `types/report.ts` (~50 lines)

**PDF Components:**
4. `components/reports/pdf/report-document.tsx` (~100 lines)
5. `components/reports/pdf/cover-page.tsx` (~80 lines)
6. `components/reports/pdf/executive-summary.tsx` (~120 lines)
7. `components/reports/pdf/methodology.tsx` (~80 lines)
8. `components/reports/pdf/overall-score.tsx` (~100 lines)
9. `components/reports/pdf/competitive-benchmark.tsx` (~120 lines)
10. `components/reports/pdf/dimension-visibility.tsx` (~100 lines)
11. `components/reports/pdf/dimension-content.tsx` (~100 lines)
12. `components/reports/pdf/dimension-data.tsx` (~100 lines)
13. `components/reports/pdf/dimension-ai-opt.tsx` (~100 lines)
14. `components/reports/pdf/service-roadmap.tsx` (~120 lines)
15. `components/reports/pdf/appendix.tsx` (~80 lines)
16. `components/reports/pdf/styles.ts` (~150 lines)

**UI Components:**
17. `components/reports/report-customization-modal.tsx` (~200 lines)

**API Routes:**
18. `app/api/reports/[assessmentId]/generate/route.ts` (~120 lines)

**Tests:**
19. `__tests__/services/report-generation-service.test.ts` (~150 lines)
20. `__tests__/services/chart-generation-service.test.ts` (~100 lines)

**Total:** ~2,220 lines of new code

### Modified Files (2 files)

1. `app/(auth)/assessments/[id]/page.tsx`
   - Add "Generate PDF Report" button
   - Add report customization modal trigger
   - (~20 lines added)

2. `package.json`
   - Add 4 new dependencies
   - (~4 lines added)

---

## Validation Criteria

### Type Safety ✅
```bash
npm run type-check
# Expected: 0 errors in new files
```

### Unit Tests ✅
```bash
npm test -- report-generation-service.test.ts
npm test -- chart-generation-service.test.ts
# Expected: All tests pass
```

### Build ✅
```bash
npm run build
# Expected: Build succeeds
# Warning: canvas package requires node-gyp (native compilation)
# May need to install build tools on deployment platform
```

### Manual Testing Checklist

**E2E Test Flow:**
1. ✅ Navigate to existing assessment
2. ✅ Click "Generate PDF Report" button
3. ✅ Customize report (client name, logo, consultant)
4. ✅ Select branding template (Accenture Song)
5. ✅ Click "Generate"
6. ✅ PDF downloads automatically
7. ✅ Open PDF in viewer
8. ✅ Verify 11 pages present
9. ✅ Verify charts render correctly
10. ✅ Verify data accuracy (scores match UI)
11. ✅ Verify branding (Accenture Song logo)
12. ✅ Verify professional formatting

**Quality Checks:**
- [ ] All charts render (gauge, dimension, competitive)
- [ ] Client logo displays correctly (if uploaded)
- [ ] Scores match assessment data exactly
- [ ] Competitive benchmark shows correct rank (#X of N)
- [ ] Recommendations are relevant and actionable
- [ ] No layout issues (text overflow, broken images)
- [ ] Professional typography and spacing
- [ ] Print-ready quality (300 DPI equivalent)

### Performance Targets

- **PDF Generation Time:** < 10 seconds
- **File Size:** < 5 MB per report
- **Memory Usage:** < 500 MB during generation
- **Concurrent Requests:** Support 5 concurrent report generations

---

## Risk Assessment

### Technical Risks

**1. Canvas Native Dependency (Medium Risk)**
- **Issue:** `canvas` package requires native compilation (node-gyp)
- **Impact:** May fail on platforms without build tools
- **Mitigation:**
  - Test on Vercel deployment early
  - Consider alternative: Puppeteer PDF generation (no native deps)
  - Document deployment requirements

**2. Chart Rendering Performance (Low Risk)**
- **Issue:** Chart.js rendering may be slow for complex charts
- **Impact:** Report generation takes > 10 seconds
- **Mitigation:**
  - Cache chart images (same assessment = same charts)
  - Use simple chart types (bar, doughnut only)
  - Optimize chart size (800x400px, not 4K)

**3. PDF File Size (Low Risk)**
- **Issue:** High-res images may bloat PDF size
- **Impact:** > 5 MB per report (slow downloads)
- **Mitigation:**
  - Compress chart images (PNG with 80% quality)
  - Optimize client logo (resize to max 200x200px)
  - Use web-safe fonts (Helvetica, not custom fonts)

### Business Risks

**1. Branding Approval (Low Risk)**
- **Issue:** Accenture Song may not approve branding usage
- **Impact:** Need to use generic white-label template
- **Mitigation:**
  - Implement 3 templates (Accenture, generic, custom)
  - Get branding approval early
  - Default to generic if uncertain

**2. Report Quality Expectations (Medium Risk)**
- **Issue:** Consultants may expect McKinsey-level report quality
- **Impact:** Report doesn't meet professional standards
- **Mitigation:**
  - Get design feedback from consultants early
  - Iterate on template based on feedback
  - Consider hiring graphic designer for polish

---

## Success Criteria

### Functional Requirements ✅
- [ ] 11-page PDF report generates successfully
- [ ] All 3 chart types render correctly (gauge, dimension, competitive)
- [ ] Client logo uploads and displays
- [ ] Branding templates switch correctly (Accenture vs. generic)
- [ ] Report downloads as PDF file
- [ ] Data matches assessment exactly (scores, benchmarks)

### Non-Functional Requirements ✅
- [ ] Type-safe (0 TypeScript errors)
- [ ] Unit tests pass (report service, chart service)
- [ ] Build succeeds (including native dependencies)
- [ ] Generation time < 10 seconds
- [ ] File size < 5 MB
- [ ] Professional design quality

### Business Requirements ✅
- [ ] Report enables $75k-$150k Starter assessments
- [ ] Report identifies $100k-$300k service opportunities
- [ ] Report positions consultant as expert
- [ ] Report is presentation-ready (no edits needed)
- [ ] Report competitive with industry standards

---

## Timeline Estimate

**Total Time:** 2-3 weeks (80-120 hours)

### Week 1: Foundation (40 hours)
- **Day 1-2:** Setup (10 hours)
  - Install dependencies
  - Create file structure
  - Setup chart generation service
  - Test chart rendering

- **Day 3-5:** PDF Components (30 hours)
  - Create React-PDF document wrapper
  - Build 11 page components
  - Implement PDF styles
  - Test individual pages

### Week 2: Integration (40 hours)
- **Day 1-2:** Report Service (15 hours)
  - Implement report generation service
  - Fetch assessment data
  - Generate charts
  - Assemble PDF

- **Day 3-4:** API Routes (10 hours)
  - Create POST /api/reports/[id]/generate
  - Add error handling
  - Test API endpoint

- **Day 5:** UI Integration (15 hours)
  - Add report button to assessment page
  - Create customization modal
  - Implement file download
  - Test E2E flow

### Week 3: Polish & Testing (40 hours)
- **Day 1-2:** Testing (20 hours)
  - Unit tests (services)
  - Integration tests (API)
  - Manual E2E testing
  - Fix bugs

- **Day 3-4:** Design Polish (10 hours)
  - Refine typography
  - Adjust chart colors
  - Improve layout spacing
  - Optimize for print

- **Day 5:** Deployment & Validation (10 hours)
  - Deploy to staging
  - Test native dependencies on Vercel
  - Performance testing
  - Final validation

---

## Cost Estimate

### Development Cost
- **80-120 hours** × **$150-200/hour** = **$12k-24k**

### Infrastructure Cost (Monthly)
- **Vercel Pro:** $20/month (existing)
- **Supabase Pro:** $25/month (existing)
- **Additional compute:** ~$10/month (report generation)
- **Storage:** ~$5/month (cached chart images)
- **Total:** ~$60/month (no significant increase)

### Third-Party Services
- **None required** (all open-source libraries)

---

## Deployment Requirements

### Vercel Configuration

**Build Command:**
```bash
npm run build
```

**Install Command:**
```bash
npm install
# Note: canvas package requires node-gyp
# Vercel has build tools pre-installed
```

**Environment Variables:**
- Existing variables (NEXT_PUBLIC_SUPABASE_URL, etc.)
- No new variables needed

**Build Settings:**
```json
{
  "functions": {
    "app/api/reports/[assessmentId]/generate/route.ts": {
      "maxDuration": 30,
      "memory": 1024
    }
  }
}
```

### Canvas Package Notes

**Vercel Support:** ✅ Supported
- Vercel Edge Runtime: ❌ Not compatible (use Node.js runtime)
- Vercel Serverless: ✅ Compatible (pre-installed build tools)

**Alternative if canvas fails:**
```typescript
// Fallback: Use Puppeteer for PDF generation
// (Heavier, but no native dependencies)
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';

const browser = await puppeteer.launch({
  args: chromium.args,
  executablePath: await chromium.executablePath(),
});
```

---

## Next Steps After Approval

1. **Install Dependencies**
   ```bash
   npm install @react-pdf/renderer chartjs-node-canvas chart.js canvas
   ```

2. **Create File Structure**
   ```bash
   mkdir -p lib/services components/reports/pdf app/api/reports/[assessmentId]/generate
   mkdir -p __tests__/services
   ```

3. **Implement Services** (chart generation, report generation)

4. **Build PDF Components** (11 page components + styles)

5. **Create API Routes** (POST /api/reports/[id]/generate)

6. **Add UI Integration** (report button, customization modal)

7. **Write Tests** (unit tests for services)

8. **Manual Testing** (E2E flow, visual quality)

9. **Deploy to Staging** (test native dependencies on Vercel)

10. **Final Validation** (performance, quality, business requirements)

---

## Competitive Analysis

### vs. Profound AI

**Profound AI:** ❌ No white-label reporting
- Clients see only web dashboard
- No PDF export
- No consultant branding

**AIQ (This Feature):** ✅ Professional white-label reports
- 11-page PDF report
- Accenture Song branding
- Consultant-customizable
- Presentation-ready deliverable

**Advantage:** AIQ enables professional consulting engagements that Profound cannot support.

---

## Strategic Impact

### Enables Service Delivery

**Phase 1: Assessment ($15k-25k)**
- ✅ Report is the deliverable (justifies price)
- ✅ Professional presentation to client stakeholders
- ✅ Tangible proof of value

**Phase 2: Strategy ($50k-200k)**
- ✅ Report identifies strategic gaps
- ✅ Recommendations drive strategy engagement
- ✅ ROI projections justify investment

**Phase 3: Content Production ($100k-300k)**
- ✅ Content gaps quantified (word counts, topics)
- ✅ Clear service roadmap
- ✅ Before/after metrics for ROI

**Phase 4: Technical Implementation ($75k-150k)**
- ✅ Technical recommendations documented
- ✅ Data quality issues identified
- ✅ Implementation checklist

**Phase 5: Optimization Retainer ($150k-$500k/year)**
- ✅ Ongoing monitoring justified
- ✅ Competitive tracking value demonstrated
- ✅ Continuous improvement roadmap

---

## Decision Required

**Approve Phase 6 implementation?**

- ✅ Strategic alignment confirmed
- ✅ Business model compliance verified
- ✅ Technical approach validated
- ✅ Timeline realistic (2-3 weeks)
- ✅ Cost justified ($12k-24k dev, $0 new infrastructure)
- ✅ Competitive advantage clear

**If approved:** Begin implementation immediately (Week 1: Foundation)

**If changes needed:** Specify revisions to specification

---

**Status:** 🟡 AWAITING APPROVAL
**Phase:** 6 of 11
**Timeline:** 2-3 weeks
**Next Phase:** Phase 7 (Content Intelligence, 4-5 weeks)

---

**Gate 1 Specification Complete**
**Date:** 2025-10-26
**Estimated Start:** Upon approval
**Estimated Completion:** 2-3 weeks from start
