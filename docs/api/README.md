# AIQ API Documentation

**Complete API reference for the AIQ platform.**

All API routes are serverless functions built with Next.js 15 App Router.

---

## Base URL

**Production:** `https://aiq.signalx.studio/api`  
**Development:** `http://localhost:3000/api`

---

## Authentication

All API endpoints require authentication via Supabase session cookies. Include the session cookie in all requests.

---

## API Endpoints

### Query Management

#### Query Generation
- **POST** `/api/queries/generate` - Generate queries using AI
  - Generate realistic consumer queries based on industry, persona, and buyer journey
  - See: [Query Generation Guide](../../documentation/docs/user-guide/query-generation.md)

### Query Execution & Status

#### Stream Status
- **GET** `/api/stream/query-status/[queryId]` - Get real-time query execution status
- **GET** `/api/stream/batch-status/[batchId]` - Get batch execution status

### Content Management

#### Content Library
- **POST** `/api/content-library` - Create content item
- **GET** `/api/content-library` - List content items (with filters)
- **GET** `/api/content-library/[id]` - Get specific content item
- **PUT** `/api/content-library/[id]` - Update content item
- **DELETE** `/api/content-library/[id]` - Delete content item

#### Content Briefs
- **POST** `/api/content/briefs` - Generate content briefs from competitive benchmark
- **GET** `/api/content/briefs` - Get all content briefs for organization
- **GET** `/api/content/briefs/[id]` - Get specific content brief
- **POST** `/api/content/briefs/[id]/generate` - Generate content from brief

#### Content Generation
- **POST** `/api/content/generate` - Generate content using AI
- **GET** `/api/content/[id]` - Get generated content
- **GET** `/api/content/generations/[id]` - Get generation details

#### Content Gaps
- **POST** `/api/content-gaps/analyze` - Analyze content gaps

### Citation & Source Intelligence

#### Citation Analysis
- **POST** `/api/citation-diversity/analyze` - Analyze citation diversity
- **POST** `/api/citation-diversity/compare` - Compare citation diversity
- **POST** `/api/citation-quality/analyze` - Analyze citation quality
- **POST** `/api/citation-quality/score` - Score citation quality

#### Citation Sources
- **POST** `/api/citation-sources/analyze` - Analyze citation sources
- **POST** `/api/citation-sources/enrich` - Enrich citation source data

#### Source Authority
- **POST** `/api/source-authority` - Analyze source authority
- **GET** `/api/source-authority/sources` - List citation sources
- **POST** `/api/source-authority/sources` - Create citation source
- **GET** `/api/source-authority/sources/[id]` - Get specific source
- **PUT** `/api/source-authority/sources/[id]` - Update source

### Structured Data & Schema

#### Structured Data Audit
- **POST** `/api/structured-data/audit` - Audit URL(s) for structured data
- **GET** `/api/structured-data/audit` - Get aggregate analysis
- **GET** `/api/structured-data/audits` - List all audits
- **GET** `/api/structured-data/audits/[id]` - Get specific audit

#### Schema Audit
- **POST** `/api/schema-audit/analyze` - Analyze schema markup

### Backlinks & Link Analysis

#### Backlinks
- **POST** `/api/backlinks/fetch` - Fetch backlinks for URL
- **GET** `/api/backlinks/profile` - Get backlink profile
- **POST** `/api/backlinks/correlate` - Correlate backlinks with citations

### Crawler & Analytics

#### Crawler
- **GET** `/api/crawler/analytics` - Get crawler analytics
- **POST** `/api/crawler/log` - Log crawler activity
- **POST** `/api/crawler/pattern` - Analyze URL patterns

#### Crawler Analytics
- **POST** `/api/crawler-analytics/analyze` - Analyze crawler data

### Trends & Forecasting

#### Trend Analysis
- **POST** `/api/trends/analyze` - Analyze citation trends
- **GET** `/api/trends/anomalies` - Detect anomalies
- **GET** `/api/trends/citations` - Get citation trends
- **POST** `/api/trends/forecast` - Forecast future trends
- **POST** `/api/trends/multi` - Multi-metric trend analysis

### Assessments & Scoring

#### AEO Assessments
- **POST** `/api/assessments/score` - Calculate AEO readiness score
  - Comprehensive 0-100 score measuring brand readiness for AI search engines
  - See: [AEO Score Documentation](../../documentation/docs/concepts/aeo-geo.md)

### ROI Tracking

#### ROI Analysis
- **POST** `/api/roi/calculate` - Calculate ROI metrics
- **GET** `/api/roi/dashboard` - Get ROI dashboard data
- **POST** `/api/roi/ga4` - Integrate Google Analytics 4 data
- **GET** `/api/roi/snapshots` - Get ROI snapshots
- **GET** `/api/roi/trends` - Get ROI trends

### Reports & Exports

#### Report Generation
- **POST** `/api/reports/generate` - Generate custom report

#### Scheduled Reports
- **POST** `/api/cron/reports` - Execute scheduled reports (cron endpoint)
- **GET** `/api/cron/reports/test` - Test scheduled reports endpoint
- See: [Scheduled Reports API Guide](../../documentation/docs/developer-guide/scheduled-reports-api.md)

### Consultant Features

#### Consultant Dashboard
- **GET** `/api/consultant/dashboard` - Get multi-client consultant dashboard
- **POST** `/api/consultant/engagement` - Update engagement status
- **POST** `/api/consultant/recommendations` - Generate auto-recommendations
- **POST** `/api/consultant/assign` - Assign consultant to organization

### Organizations

#### Organization Management
- **GET** `/api/organizations` - Get organization details
- **POST** `/api/organizations` - Create organization
- **PUT** `/api/organizations` - Update organization

---

## Request/Response Formats

### Standard Request Format

All POST requests expect JSON body:

```json
{
  "organizationId": "uuid",
  // ... other fields
}
```

### Standard Response Format

**Success:**
```json
{
  "success": true,
  "data": { /* response data */ },
  "count": 10
}
```

**Error:**
```json
{
  "error": "Error message",
  "details": { /* error details */ }
}
```

### Status Codes

- `200` - Success (GET requests)
- `201` - Created (POST requests)
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

---

## Common Parameters

### Organization ID
Most endpoints require `organizationId` as a query parameter or in the request body. This enables multi-tenant data isolation.

### Pagination
Endpoints that return lists support pagination:
- `limit` - Number of items per page (default: 100)
- `offset` - Number of items to skip (default: 0)

### Filtering
Many endpoints support filtering via query parameters:
- `search` - Text search
- `startDate` / `endDate` - Date range filtering
- Additional filters vary by endpoint

---

## Rate Limiting

API endpoints are subject to rate limiting:
- **Default:** 100 requests per minute per organization
- **Burst:** 20 requests per second

Rate limit headers are included in responses:
- `X-RateLimit-Limit` - Maximum requests allowed
- `X-RateLimit-Remaining` - Remaining requests
- `X-RateLimit-Reset` - Time when limit resets

---

## Error Handling

All errors follow a consistent format:

```json
{
  "error": "Error type",
  "message": "Human-readable error message",
  "details": {
    "field": "validation error for field"
  }
}
```

### Common Errors

- **Missing required field:** `organizationId is required`
- **Validation failed:** `Validation failed` with details object
- **Not found:** `Resource not found`
- **Unauthorized:** `Authentication required`

---

## Examples

### Generate Queries

```bash
curl -X POST https://aiq.signalx.studio/api/queries/generate \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{
    "organizationId": "org-uuid",
    "industry": "home-improvement",
    "persona": "homeowner",
    "buyerJourneyStage": "awareness",
    "count": 20
  }'
```

### Get Content Library

```bash
curl "https://aiq.signalx.studio/api/content-library?organizationId=org-uuid&limit=10&offset=0" \
  -H "Cookie: sb-access-token=..."
```

### Analyze Citation Trends

```bash
curl -X POST https://aiq.signalx.studio/api/trends/analyze \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{
    "organizationId": "org-uuid",
    "startDate": "2025-01-01",
    "endDate": "2025-01-31",
    "metrics": ["citation_rate", "domain_authority"]
  }'
```

---

## Related Documentation

- [Scheduled Reports API](../../documentation/docs/developer-guide/scheduled-reports-api.md) - Detailed scheduled reports documentation
- [User Guide](../../documentation/docs/user-guide/) - Feature-specific documentation
- [Architecture Documentation](../architecture/README.md) - System architecture
- [Development Guide](../development/DEVELOPER_GUIDE.md) - Development workflows

---

## API Versioning

Current API version: **v1**

All endpoints are versioned implicitly. Breaking changes will be communicated via:
- Release notes
- Deprecation warnings in responses
- Migration guides

---

**Last Updated:** 2025-01-09  
**Status:** Production-ready

