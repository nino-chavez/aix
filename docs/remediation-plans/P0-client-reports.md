# P0-005: Client-Facing Report Generation

**Priority**: P0 - Critical  
**Status**: Not Started  
**Gap ID**: P0-005

## Problem Statement

Consultants cannot generate white-label PDF reports for client presentation. Scheduled reports exist but are email-only and not suitable for client presentation. Consultants need professional, branded PDF reports that can be shared with clients to demonstrate AEO readiness and competitive positioning.

## Impact

- **User Impact**: Critical - Consultants can't present results to clients professionally
- **Business Impact**: Critical - Core use case for consultant workflow
- **Frequency**: High - Every client assessment requires a report

## Current State

- Scheduled reports exist (`scheduled_reports` table)
- Reports are email-only (HTML or PDF attachment)
- No white-label/branding options
- No client-facing report templates
- No way to generate one-off reports for client presentation
- Report generation service exists but limited

## Desired State

- Users can generate one-off PDF reports from query results
- Reports are white-label (no AIQ branding, or customizable branding)
- Reports include:
  - Executive summary
  - Query results and citations
  - Competitive analysis
  - AEO Readiness Score
  - Recommendations
  - Client branding/logo (optional)
- Reports are professionally formatted
- Reports can be downloaded or shared via link

## Solution Approach

1. Create report generation service for PDF reports
2. Create report templates
3. Add "Generate Report" functionality to query results and analytics
4. Add report customization options (branding, sections)
5. Create report preview
6. Add report sharing functionality

## Implementation Steps

1. **Set Up PDF Generation**
   - Choose PDF library (react-pdf, pdfkit, puppeteer, etc.)
   - Create PDF template structure
   - Design report layout

2. **Create Report Templates**
   - Executive Summary template
   - Detailed Analysis template
   - Competitive Intelligence template
   - Custom template option

3. **Create Report Generation Service**
   - Add `lib/services/report-generation-service.ts`
   - Functions: `generatePDFReport`, `generateReportFromQueries`, `generateReportFromAnalytics`
   - Support template selection
   - Support branding customization

4. **Create Report Generation UI**
   - Add "Generate Report" button to query detail page
   - Add "Generate Report" button to analytics dashboard
   - Create report configuration dialog
   - Add report preview
   - Add report download/sharing

5. **Add Report Customization**
   - Allow client logo upload
   - Allow color scheme customization
   - Allow section selection
   - Allow date range selection

6. **Add Report Storage and Sharing**
   - Store generated reports
   - Generate shareable links
   - Add report expiration
   - Track report views

## Files to Create

- `lib/services/report-generation-service.ts` - Report generation service
- `app/actions/reports.ts` - Report server actions
- `components/dashboard/reports/ReportGenerator.tsx` - Report generation UI
- `components/dashboard/reports/ReportPreview.tsx` - Report preview component
- `app/dashboard/reports/page.tsx` - Reports management page
- `app/dashboard/reports/[id]/page.tsx` - Report detail/view page

## Files to Modify

- `components/dashboard/analytics/QueryDetailView.tsx` - Add "Generate Report" button
- `app/dashboard/analytics/page.tsx` - Add "Generate Report" button
- `app/dashboard/layout.tsx` - Add "Reports" to navigation (if needed)

## Dependencies

- PDF generation library
- Report template system
- File storage (for generated reports)
- Sharing system (for report links)

## Acceptance Criteria

- [ ] Users can generate PDF reports from query results
- [ ] Users can generate PDF reports from analytics dashboard
- [ ] Reports are professionally formatted
- [ ] Reports include executive summary
- [ ] Reports include query results and citations
- [ ] Reports include competitive analysis
- [ ] Reports include AEO Readiness Score
- [ ] Reports include recommendations
- [ ] Reports can be customized (logo, colors, sections)
- [ ] Reports can be downloaded
- [ ] Reports can be shared via link
- [ ] Reports are white-label (no AIQ branding, or optional)

## Testing Plan

1. **Unit Tests**
   - Test report generation service
   - Test PDF template rendering
   - Test report data formatting

2. **Integration Tests**
   - Test report generation from UI
   - Test report download
   - Test report sharing

3. **Manual Testing**
   - Generate report from query results
   - Generate report from analytics
   - Test report customization
   - Test report download
   - Test report sharing
   - Verify report formatting and content

## Effort Estimate

- **Development**: 12-16 hours
- **Testing**: 3-4 hours
- **Total**: 15-20 hours

## Risk Assessment

- **Medium Risk**: PDF generation can be complex
- **Potential Issues**:
  - PDF library selection and learning curve
  - Report formatting complexity
  - Large reports may be slow to generate
  - File storage requirements
  - Branding customization complexity

## Implementation Notes

- Consider using react-pdf for React-based PDF generation
- Or use puppeteer for HTML-to-PDF conversion (more flexible)
- May want to start with simple template, add customization later
- Consider caching generated reports
- May want to add report templates library
- Consider adding report scheduling (already exists for scheduled reports)

