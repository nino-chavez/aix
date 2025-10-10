# Phase 22: UX/Workflow Improvements

**Duration:** 13-17 days
**Priority:** MEDIUM-HIGH
**Status:** In Progress

---

## Overview

Phase 22 focuses on enhancing user experience and workflow efficiency through intelligent recommendations, saved configurations, bulk operations, and natural language interfaces.

---

## Sprint 1: Smart Query Recommendations (4-5 days)

### Objectives
- AI-powered query recommendations based on business context, performance, and trends
- Personalized suggestions based on user behavior and org patterns
- Real-time recommendation engine with confidence scoring

### Database Schema

**Tables:**
1. `query_recommendations` - Stores generated recommendations
2. `recommendation_rules` - Configurable recommendation logic
3. `recommendation_feedback` - User feedback (helpful/not helpful)
4. `user_recommendation_preferences` - Per-user recommendation settings

**Helper Functions:**
1. `generate_recommendations()` - Main recommendation generation
2. `get_trending_queries()` - Identify trending patterns
3. `get_similar_queries()` - Find similar high-performing queries
4. `record_recommendation_click()` - Track engagement
5. `get_recommendation_stats()` - Analytics on recommendation performance

### Service Layer

**QueryRecommendationService:**
- `generateRecommendations(orgId, userId, context)` - Generate personalized recommendations
- `getRuleBasedRecommendations(orgId)` - Rule-based suggestions
- `getAiRecommendations(orgId, context)` - Claude AI-powered suggestions
- `getSimilarQueries(queryId, limit)` - Find similar high-performers
- `getTrendingQueries(orgId, days)` - Trending query patterns
- `recordFeedback(recommendationId, helpful)` - Track feedback
- `getRecommendationStats(orgId)` - Performance metrics

### AI Integration

**Claude API Prompts:**
```
Given business context and query performance data, recommend high-value queries.

Context:
- Industry: {industry}
- Goals: {goals}
- Top performing queries: {top_queries}
- Recent searches: {recent_searches}

Generate 5-10 recommendations with:
1. Query text
2. Rationale (why valuable)
3. Confidence score (0-100)
4. Expected citation potential
5. Target persona

Return as JSON array.
```

### Server Actions
1. `getQueryRecommendations()` - Fetch recommendations for dashboard
2. `recordRecommendationFeedback()` - Submit helpful/not helpful
3. `dismissRecommendation()` - Hide recommendation
4. `executeRecommendation()` - Convert recommendation to actual query
5. `updateRecommendationPreferences()` - Configure recommendation settings

### UI Components

**RecommendationsPanel (Dashboard Widget):**
- Displays top 5-10 recommendations
- Shows confidence scores and rationale
- "Execute Query" button to act on recommendation
- Thumbs up/down feedback
- Dismiss option

**RecommendationSettingsPage:**
- Enable/disable recommendation types
- Frequency preferences
- Industry/persona filters
- Notification settings

### Key Features
- Real-time recommendations on dashboard
- Multiple recommendation strategies (rule-based, AI-powered, trending, similar)
- Confidence scoring for each recommendation
- Click-through and feedback tracking
- Personalization based on user behavior

---

## Sprint 2: Saved Views & Filters (3-4 days)

### Objectives
- Save dashboard configurations (filters, columns, sorting)
- Quick-switch between saved views
- Share views with team members
- Default views per user/org

### Database Schema

**Tables:**
1. `saved_views` - View configurations
2. `view_filters` - Filter definitions
3. `view_shares` - Shared view access

**Key Fields:**
- view_name, description, is_default
- filter_config (JSONB - filters, sorting, columns)
- visibility (private, team, org)
- created_by, shared_with[]

### Features
- Save current dashboard state as named view
- Pin frequently used views
- Set default view
- Share views with specific users or entire org
- Clone and modify existing views

---

## Sprint 3: Bulk Operations (3-4 days)

### Objectives
- Select multiple queries/prompts/tests
- Perform batch actions
- Bulk export, delete, tag, categorize
- Progress tracking for long operations

### Database Schema

**Tables:**
1. `bulk_operations` - Operation tracking
2. `bulk_operation_items` - Items in each operation

### Features
- Checkbox selection in all list views
- "Select all" with filters
- Bulk actions menu
- Progress indicators
- Undo support for destructive actions
- Export to CSV/JSON

---

## Sprint 4: Natural Language Query Builder (3-4 days)

### Objectives
- Type queries in natural language
- AI converts to filters and search criteria
- Interactive query refinement
- Query templates from common phrases

### AI Integration

**Claude API:**
```
Convert this natural language request into structured filters:

Request: "show queries from last week with more than 5 citations"

Return JSON:
{
  "date_range": { "start": "...", "end": "..." },
  "filters": [
    { "field": "citation_count", "operator": "gt", "value": 5 }
  ],
  "sort": { "field": "created_at", "order": "desc" }
}
```

### Features
- Natural language input box
- Real-time parsing and preview
- Suggested refinements
- Save parsed queries as filters
- Common query templates

---

## Success Metrics

### Sprint 1 (Recommendations)
- 70%+ of users view recommendations
- 30%+ click-through rate on recommendations
- 60%+ "helpful" feedback rate
- Average 5+ recommendations per user per session

### Sprint 2 (Saved Views)
- 50%+ of users create at least 1 saved view
- Average 3+ views per active user
- 20%+ of users share views with team

### Sprint 3 (Bulk Operations)
- 40%+ of users perform bulk actions
- Average 10+ items per bulk operation
- Time savings of 50%+ vs individual actions

### Sprint 4 (NL Query Builder)
- 60%+ of users try natural language queries
- 80%+ successful query parsing
- 50%+ of users prefer NL over manual filters

---

## Technical Architecture

### Recommendation Engine
```
┌─────────────────┐
│ User Context    │
│ - Recent queries│
│ - Industry      │
│ - Goals         │
└────────┬────────┘
         │
         ▼
┌─────────────────┐      ┌──────────────┐
│ Rule Engine     │◄────►│ Claude API   │
│ - Trending      │      │ - AI Context │
│ - Similar       │      │ - Reasoning  │
│ - Performance   │      └──────────────┘
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Ranking &       │
│ Scoring         │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Recommendations │
│ Dashboard       │
└─────────────────┘
```

### Saved Views Storage
```typescript
interface SavedView {
  id: string;
  name: string;
  description?: string;
  config: {
    filters: Filter[];
    columns: string[];
    sorting: { field: string; order: 'asc' | 'desc' };
    grouping?: string;
  };
  visibility: 'private' | 'team' | 'org';
  is_default: boolean;
}
```

---

## Phase 22 Deliverables

### Code
- 4 database migrations
- 4 service classes
- 20+ server actions
- 15+ UI components
- Estimated 4,500+ lines

### Documentation
- Sprint completion reports
- API documentation
- User guides
- Phase completion summary

### Testing
- Unit tests for services
- Integration tests for recommendations
- E2E tests for bulk operations
- Performance testing for large datasets

---

## Next Steps

1. Start Sprint 1: Smart Query Recommendations
2. Create database schema
3. Build recommendation service
4. Implement Claude API integration
5. Create UI components
6. Test and deploy

**Ready to begin Sprint 1 implementation.**
