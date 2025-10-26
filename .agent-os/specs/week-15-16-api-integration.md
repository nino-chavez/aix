# Week 15-16 Addendum: API Integration

**Date:** 2025-10-26
**Phase:** 5, Week 15-16 (API Integration)
**Priority:** ⭐⭐⭐ CRITICAL (UI is blocked without these APIs)

---

## Overview

The UI components created in Week 15-16 expect RESTful API routes that don't fully align with the existing Week 13-14 APIs. This spec defines the missing routes needed to connect the UI.

---

## Current State

### Existing APIs (Week 13-14)

```
✅ POST /api/content/briefs - Generate briefs from benchmark
✅ GET /api/content/briefs - List briefs for organization
✅ POST /api/content/generate - Generate content from brief
✅ GET /api/content/generations/:id - Get generation
✅ PATCH /api/content/generations/:id - Update generation
```

### UI Expectations (Week 15-16)

```
❌ GET /api/content/briefs/:id - Get specific brief
❌ POST /api/content/briefs/:id/generate - Generate content from brief
❌ GET /api/content/:id - Get generation (expects /content/:id not /content/generations/:id)
❌ PATCH /api/content/:id - Update generation (expects /content/:id not /content/generations/:id)
```

### Gap Analysis

**Missing Routes:**
1. `GET /api/content/briefs/[id]` - Get specific brief by ID
2. `POST /api/content/briefs/[id]/generate` - Generate content from brief

**Path Mismatches:**
3. UI expects `/api/content/:id` but API provides `/api/content/generations/:id`

---

## Deliverables

### Option A: Create Missing Routes (Recommended)

**Approach:** Create new RESTful routes to match UI expectations

**Files to Create:**
1. `app/api/content/briefs/[id]/route.ts` (GET)
2. `app/api/content/briefs/[id]/generate/route.ts` (POST)
3. `app/api/content/[id]/route.ts` (GET, PATCH) - Alias to generations

**Pros:**
- RESTful, intuitive API structure
- No UI changes needed
- Better developer experience

**Cons:**
- Slight code duplication (aliasing)
- 3 new files

---

### Option B: Update UI to Use Existing APIs

**Approach:** Modify UI to call existing flat-structure APIs

**Files to Update:**
1. `app/(auth)/content-briefs/page.tsx` - Update API calls
2. `app/(auth)/content-briefs/[id]/edit/page.tsx` - Update API calls

**Pros:**
- No new API files
- Uses existing infrastructure

**Cons:**
- Less RESTful
- UI logic more complex
- Requires re-testing UI

---

## Recommendation: Option A (Create Missing Routes)

**Rationale:**
- RESTful routes are industry standard
- Easier to understand and maintain
- UI already built and tested with this structure
- Minimal additional code (mostly aliases)

**Implementation Time:** 30-45 minutes
**Risk:** LOW (simple CRUD routes)

---

## Implementation Plan (Option A)

### File 1: GET Brief by ID

**Path:** `app/api/content/briefs/[id]/route.ts`

```typescript
/**
 * GET /api/content/briefs/[id]?organizationId=xxx
 * Get specific content brief by ID
 */
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const organizationId = searchParams.get('organizationId');

  if (!organizationId) {
    return NextResponse.json(
      { error: 'organizationId query parameter is required' },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  const { data: brief, error } = await supabase
    .from('content_briefs')
    .select('*')
    .eq('id', id)
    .eq('organization_id', organizationId)
    .single();

  if (error || !brief) {
    return NextResponse.json(
      { error: 'Content brief not found' },
      { status: 404 }
    );
  }

  return NextResponse.json(brief);
}
```

---

### File 2: Generate Content from Brief

**Path:** `app/api/content/briefs/[id]/generate/route.ts`

```typescript
/**
 * POST /api/content/briefs/[id]/generate
 * Generate content from a specific brief
 */
import { generateContent } from '@/lib/services/content-generation-service';

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { id: briefId } = await params;
  const body = await request.json();

  const { organizationId, model, customInstructions } = body;

  if (!organizationId) {
    return NextResponse.json(
      { error: 'organizationId is required' },
      { status: 400 }
    );
  }

  // Generate content
  const generation = await generateContent({
    briefId,
    organizationId,
    model,
    customInstructions,
  });

  return NextResponse.json({
    contentId: generation.id,
    generation,
  });
}
```

---

### File 3: Content Alias Routes

**Path:** `app/api/content/[id]/route.ts`

```typescript
/**
 * Alias for /api/content/generations/[id]
 * Provides cleaner URL structure for UI
 */
import { getContentGeneration, updateContentGeneration } from '@/lib/services/content-generation-service';

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const organizationId = searchParams.get('organizationId');

  if (!organizationId) {
    return NextResponse.json(
      { error: 'organizationId query parameter is required' },
      { status: 400 }
    );
  }

  const generation = await getContentGeneration(id, organizationId);

  return NextResponse.json({
    id: generation.id,
    content: generation.contentDraft,
    aeoScore: generation.aeoReadinessEstimate,
    createdAt: generation.createdAt.toISOString(),
    updatedAt: generation.updatedAt.toISOString(),
  });
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const body = await request.json();

  const { organizationId, content } = body;

  if (!organizationId) {
    return NextResponse.json(
      { error: 'organizationId is required' },
      { status: 400 }
    );
  }

  const updatedGeneration = await updateContentGeneration(id, organizationId, {
    contentDraft: content,
  });

  return NextResponse.json(updatedGeneration);
}
```

---

## Validation

### Manual Testing

1. **GET /api/content/briefs/:id**
   ```bash
   curl -X GET "http://localhost:3300/api/content/briefs/[id]?organizationId=[org-id]"
   ```
   - [ ] Returns brief JSON
   - [ ] Returns 404 for invalid ID
   - [ ] Returns 400 without organizationId
   - [ ] Enforces RLS (cannot access other org's briefs)

2. **POST /api/content/briefs/:id/generate**
   ```bash
   curl -X POST "http://localhost:3300/api/content/briefs/[id]/generate" \
     -H "Content-Type: application/json" \
     -d '{"organizationId":"[org-id]","model":"claude-sonnet-4-5"}'
   ```
   - [ ] Returns contentId
   - [ ] Brief status updated to 'content_generated'
   - [ ] Content saved to database
   - [ ] Returns 404 for invalid brief ID

3. **GET /api/content/:id**
   ```bash
   curl -X GET "http://localhost:3300/api/content/[id]?organizationId=[org-id]"
   ```
   - [ ] Returns generation with content, aeoScore, timestamps
   - [ ] Returns 404 for invalid ID

4. **PATCH /api/content/:id**
   ```bash
   curl -X PATCH "http://localhost:3300/api/content/[id]" \
     -H "Content-Type: application/json" \
     -d '{"organizationId":"[org-id]","content":"Updated content"}'
   ```
   - [ ] Updates content successfully
   - [ ] Recalculates word count
   - [ ] Returns updated generation

### End-to-End Flow

1. **Generate Briefs**
   - Navigate to `/content-briefs`
   - Select benchmark
   - Click "Generate Briefs"
   - [ ] Briefs load successfully
   - [ ] Priority badges render
   - [ ] Competitive insights display

2. **Generate Content**
   - Click "Generate Content" on a brief
   - [ ] Loading state shows
   - [ ] Redirects to editor page
   - [ ] Content populated in textarea

3. **Edit & Auto-Save**
   - Type in editor
   - [ ] Word count updates
   - [ ] "Saving..." badge appears
   - [ ] "Saved" badge appears after 2 seconds
   - [ ] Refresh page shows updated content

---

## Success Criteria

**API Routes:**
- [ ] All 3 routes created and type-safe
- [ ] GET /api/content/briefs/:id returns brief
- [ ] POST /api/content/briefs/:id/generate creates content
- [ ] GET /api/content/:id returns generation
- [ ] PATCH /api/content/:id updates content

**Type-Check:**
- [ ] `npm run type-check` passes (0 errors in new files)

**Manual Testing:**
- [ ] End-to-end flow works (benchmark → briefs → content → edit → save)
- [ ] Error states display correctly (no benchmark, LLM failures)
- [ ] Multi-tenant isolation enforced (RLS)

---

## Timeline

**Estimated Time:** 30-45 minutes

**Breakdown:**
- Create 3 API route files: 20 minutes
- Manual testing: 15 minutes
- Type-check validation: 5 minutes
- Documentation update: 5 minutes

---

## Next Steps After Completion

With APIs connected, the complete Week 15-16 deliverable will be:

1. **UI Components** ✅ (11 files completed)
2. **Testing** ✅ (4 test files completed)
3. **API Routes** ⏳ (3 files to create)
4. **E2E Flow Validation** (manual testing)

**Final Status:** Week 15-16 COMPLETE, platform ready for pilot testing

---

**Status:** PROPOSED
**Estimated Effort:** 30-45 minutes
**Blocker:** UI cannot function without these APIs
