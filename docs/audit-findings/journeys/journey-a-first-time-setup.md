# Journey A: First-Time Setup

**Journey Type**: Onboarding  
**User Type**: New User (Consultant/Agency)  
**Goal**: Set up organization and execute first query

## Journey Steps

1. **Sign Up / Authentication**
   - User signs up via email or OAuth (Google)
   - Redirected to `/onboarding` page
   - **Status**: ✅ Implemented

2. **Organization Setup**
   - User enters organization name (required)
   - User enters domain (optional)
   - User clicks "Continue to Dashboard"
   - Organization created via API
   - **Status**: ✅ Implemented
   - **Friction Points**:
     - No guidance on what organization name should be
     - No explanation of what domain is used for
     - No option to skip and set up later

3. **Redirect to Dashboard**
   - User redirected to `/dashboard/analytics`
   - **Status**: ✅ Implemented
   - **Friction Points**:
     - User lands on analytics page with no data
     - No guidance on what to do next
     - No welcome tour or onboarding checklist

4. **API Key Configuration**
   - User needs to configure API keys to execute queries
   - User navigates to Settings → API Keys
   - User adds API keys for LLM providers
   - **Status**: ✅ Implemented
   - **Friction Points**:
     - Not obvious that API keys are required
     - No clear guidance on where to get API keys
     - No validation feedback until query execution
     - No cost estimation before adding keys

5. **First Query Execution**
   - User navigates to Execute page
   - User sees API key status
   - User enters query and selects providers
   - User executes query
   - **Status**: ✅ Implemented
   - **Friction Points**:
     - No sample queries provided
     - No guidance on what makes a good query
     - No cost estimation before execution
     - Results may be confusing without context

6. **View Results**
   - User views query results
   - User navigates to Analytics to see citations
   - **Status**: ✅ Implemented
   - **Friction Points**:
     - Results may not be immediately understandable
     - No guidance on what to do with results
     - No next steps suggested

## Friction Points Summary

### Critical Friction Points (P0)
1. **No onboarding guidance after organization setup**
   - User lands on empty analytics page with no direction
   - **Impact**: High - Users may not know what to do next
   - **Recommendation**: Add welcome tour or onboarding checklist

2. **API key configuration not obvious**
   - Users may not realize they need API keys
   - **Impact**: High - Blocks core functionality
   - **Recommendation**: Add prominent prompt to configure API keys

3. **No sample data or demo mode**
   - Users see empty dashboards with no context
   - **Impact**: Medium - Reduces understanding of platform value
   - **Recommendation**: Add sample data or demo mode

### High-Priority Friction Points (P1)
4. **No cost estimation before execution**
   - Users don't know how much queries will cost
   - **Impact**: Medium - May cause unexpected costs
   - **Recommendation**: Add cost estimation before execution

5. **No guidance on query best practices**
   - Users may not know what makes a good query
   - **Impact**: Medium - Reduces query quality
   - **Recommendation**: Add query tips and examples

6. **Results may be confusing without context**
   - Users may not understand what to do with results
   - **Impact**: Medium - Reduces platform value
   - **Recommendation**: Add results interpretation guidance

## Gaps Identified

1. **Missing Onboarding Tour**
   - No step-by-step guide for new users
   - **Priority**: P0

2. **Missing Sample Data**
   - No demo data to show platform capabilities
   - **Priority**: P1

3. **Missing Cost Estimation**
   - No cost preview before execution
   - **Priority**: P1

4. **Missing Query Examples**
   - No sample queries provided
   - **Priority**: P1

5. **Missing Results Interpretation**
   - No guidance on what results mean
   - **Priority**: P2

## Recommendations

1. **Add Onboarding Checklist**
   - Show checklist after organization setup
   - Include: Configure API keys, Execute first query, View results, Set up brands

2. **Add Welcome Tour**
   - Interactive tour of key features
   - Highlight important areas

3. **Add Sample Data**
   - Pre-populate with demo queries and results
   - Allow users to explore before executing

4. **Add Cost Estimation**
   - Show estimated cost before execution
   - Warn users about high-cost operations

5. **Add Query Examples**
   - Provide sample queries on Execute page
   - Show best practices

6. **Add Results Interpretation**
   - Add tooltips and help text
   - Provide next steps based on results

