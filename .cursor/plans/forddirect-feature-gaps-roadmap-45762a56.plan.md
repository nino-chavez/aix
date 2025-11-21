<!-- 45762a56-b337-444d-80e9-b2962508317b 0389ddac-a64f-4200-ac62-ede816497011 -->
# Phase 1 Implementation Work Plan
## Using Existing AIQ Application As-Is

**Timeline**: 4 weeks  
**Approach**: Follow existing patterns, minimal changes to core system

---

## Prerequisites (Before Starting)

1. **API Accounts Setup** (Do this first)
   - [ ] Sign up for SerpAPI account (https://serpapi.com) - ~$50/month starter
   - [ ] Get API key and test one query manually
   - [ ] Sign up for Microsoft Azure (if needed for Bing Chat API)
   - [ ] Research Arc/Brave browser API access (may need browser automation)

2. **Development Environment**
   - [ ] Clone repository and set up local dev environment
   - [ ] Review existing client implementations: `lib/api/perplexity-client.ts`, `lib/api/claude-client.ts`
   - [ ] Understand the `BaseLLMClient` pattern

---

## Task 1: Google AI Overviews Integration
**Time**: 2 weeks | **Files**: 1 new, 4 modified

### Step 1.1: Research & API Testing (Days 1-2)

**What to do:**
1. Sign up for SerpAPI (recommended) or DataForSEO
2. Test API manually using their dashboard:
   - Query: "best Ford dealers near me"
   - Verify you can extract AI Overview snippet
   - Check response format and citation structure
3. Document the API response structure (save example JSON)

**Deliverable**: Working API key + example response JSON

---

### Step 1.2: Create Google AI Overviews Client (Days 3-6)

**File to create**: `lib/api/google-ai-overviews-client.ts`

**Copy this structure** (based on `perplexity-client.ts`):

```typescript
import {
  BaseLLMClient,
  type QueryOptions,
  type LLMResponse,
  type LLMClientConfig,
  type Citation,
} from './llm-client-base';

interface SerpAPIResponse {
  // Structure based on SerpAPI response
  // You'll need to adapt this based on actual API response
  ai_overview?: {
    text: string;
    citations?: Array<{ url: string; title?: string }>;
  };
  // ... other fields
}

export class GoogleAIOverviewsClient extends BaseLLMClient {
  private static readonly API_URL = 'https://serpapi.com/search';

  // Pricing (adjust based on SerpAPI pricing)
  private static readonly PRICING = {
    input: 0.0, // SerpAPI charges per search, not per token
    output: 0.0,
  };

  constructor(apiKey: string, model: string = 'google-ai-overviews') {
    const config: LLMClientConfig = {
      apiKey,
      provider: 'google-ai-overviews', // Will add to type later
      model,
      rateLimit: {
        requestsPerMinute: 100, // Adjust based on SerpAPI limits
      },
    };
    super(config);
  }

  async query(prompt: string, options?: QueryOptions): Promise<LLMResponse> {
    await this.waitForRateLimit();
    const startTime = Date.now();

    // Call SerpAPI
    const response = await this.retryWithBackoff<SerpAPIResponse>(
      async () => {
        const params = new URLSearchParams({
          q: prompt,
          api_key: this.config.apiKey,
          engine: 'google', // SerpAPI parameter
        });

        const res = await fetch(`${GoogleAIOverviewsClient.API_URL}?${params}`);
        
        if (!res.ok) {
          throw new Error(`SerpAPI error (${res.status})`);
        }

        return await res.json();
      },
      'Google AI Overviews query'
    );

    const latencyMs = Date.now() - startTime;

    // Extract AI Overview text
    const text = response.ai_overview?.text || '';

    // Extract citations from AI Overview
    const citations: Citation[] = (response.ai_overview?.citations || []).map(
      (cite, index) => ({
        url: cite.url,
        domain: new URL(cite.url).hostname,
        title: cite.title,
        position: index + 1,
      })
    );

    // Calculate tokens (estimate - SerpAPI doesn't provide token counts)
    const estimatedTokens = {
      input: Math.ceil(prompt.length / 4), // Rough estimate
      output: Math.ceil(text.length / 4),
      total: Math.ceil((prompt.length + text.length) / 4),
    };

    // Calculate cost (SerpAPI charges per search, not per token)
    const cost = 0.002; // Example: $0.002 per search (adjust based on plan)

    return {
      provider: 'google-ai-overviews',
      text,
      tokensUsed: estimatedTokens,
      cost,
      latencyMs,
      model: this.config.model,
      citations,
    };
  }

  estimateCost(prompt: string, expectedOutputTokens?: number): number {
    // SerpAPI charges per search, not per token
    return 0.002; // Adjust based on your plan
  }
}
```

**What you need to do:**
1. Copy the structure above
2. Adapt `SerpAPIResponse` interface to match actual API response
3. Update citation extraction logic based on actual response format
4. Adjust pricing constants based on your SerpAPI plan
5. Test the `query()` method with a real API call

**Testing**: Run a test query manually to verify it works

---

### Step 1.3: Update Type System (Day 7)

**File to modify**: `lib/api/llm-client-base.ts`

**Change this line** (around line 6):
```typescript
// BEFORE:
export type LLMProvider = 'claude' | 'gemini' | 'gpt4' | 'perplexity';

// AFTER:
export type LLMProvider = 'claude' | 'gemini' | 'gpt4' | 'perplexity' | 'google-ai-overviews';
```

**That's it!** Just add the new provider to the union type.

---

### Step 1.4: Integrate into Factory (Day 8)

**File to modify**: `lib/api/llm-client-factory.ts`

**Changes needed:**

1. **Add to PROVIDER_MAP** (around line 28):
```typescript
const PROVIDER_MAP: Record<Provider, LLMProvider> = {
  'anthropic': 'claude',
  'google': 'gemini',
  'openai': 'gpt4',
  'perplexity': 'perplexity',
  'google-ai-overviews': 'google-ai-overviews', // ADD THIS
};
```

2. **Add to REVERSE_PROVIDER_MAP** (around line 38):
```typescript
const REVERSE_PROVIDER_MAP: Record<LLMProvider, Provider> = {
  'claude': 'anthropic',
  'gemini': 'google',
  'gpt4': 'openai',
  'perplexity': 'perplexity',
  'google-ai-overviews': 'google-ai-overviews', // ADD THIS
};
```

3. **Add default model** (around line 48):
```typescript
const DEFAULT_MODELS: Record<LLMProvider, string> = {
  'claude': 'claude-sonnet-4-5-20250929',
  'gemini': 'gemini-2.5-flash',
  'gpt4': 'gpt-4o',
  'perplexity': 'sonar-pro',
  'google-ai-overviews': 'google-ai-overviews-v1', // ADD THIS
};
```

4. **Add ENV key mapping** (around line 58):
```typescript
const ENV_KEY_MAP: Record<LLMProvider, string> = {
  'claude': 'ANTHROPIC_API_KEY',
  'gemini': 'GOOGLE_API_KEY',
  'gpt4': 'OPENAI_API_KEY',
  'perplexity': 'PERPLEXITY_API_KEY',
  'google-ai-overviews': 'SERPAPI_API_KEY', // ADD THIS
};
```

5. **Add import at top**:
```typescript
import { GoogleAIOverviewsClient } from './google-ai-overviews-client';
```

6. **Add case in createLLMClient() switch** (around line 141):
```typescript
switch (provider) {
  case 'claude':
    return new ClaudeClient(apiKey, modelToUse);
  case 'gemini':
    return new GeminiLLMClient(apiKey, modelToUse);
  case 'gpt4':
    return new GPT4Client(apiKey, modelToUse);
  case 'perplexity':
    return new PerplexityClient(apiKey, modelToUse);
  case 'google-ai-overviews': // ADD THIS CASE
    return new GoogleAIOverviewsClient(apiKey, modelToUse);
  default:
    throw new Error(`Unsupported provider: ${provider}`);
}
```

**Testing**: Try creating a client - should work without errors

---

### Step 1.5: Add API Key Management (Day 9)

**File to modify**: `app/actions/api-keys.ts`

**What to find**: Look for where providers are defined (likely an enum or type)

**What to add**: Add 'google-ai-overviews' to the provider list

**Example** (if using enum):
```typescript
export type Provider = 
  | 'anthropic' 
  | 'google' 
  | 'openai' 
  | 'perplexity'
  | 'google-ai-overviews'; // ADD THIS
```

**Testing**: Go to Settings → API Keys, verify new provider appears

---

### Step 1.6: Update Cost Calculator (Day 10)

**File to modify**: `lib/utils/cost-calculator.ts`

**Find**: `PROVIDER_PRICING` constant

**Add**:
```typescript
export const PROVIDER_PRICING: Record<LLMProvider, Pricing> = {
  // ... existing providers
  'google-ai-overviews': {
    input: 0.0, // SerpAPI charges per search
    output: 0.0,
    perSearch: 0.002, // $0.002 per search (adjust based on plan)
  },
};
```

**Note**: You may need to modify the cost calculation logic if SerpAPI charges per search rather than per token.

**Testing**: Execute a query and verify cost is tracked

---

### Step 1.7: Test Integration (Days 11-12)

**What to test:**

1. **Manual Query Execution**
   - Go to dashboard
   - Create a new query
   - Select "Google AI Overviews" as provider
   - Execute query
   - Verify response appears
   - Verify citations are extracted

2. **Batch Processing**
   - Create a batch with multiple queries
   - Include Google AI Overviews in providers
   - Execute batch
   - Verify all queries complete

3. **Cost Tracking**
   - Check cost tracking in dashboard
   - Verify costs are recorded correctly

4. **AEO Score**
   - Run AEO Readiness Score calculation
   - Verify Google AI Overviews citations are included

**Files to check if issues:**
- `app/actions/queries.ts` - query execution
- `lib/services/llm-batch-processor.ts` - batch processing
- Dashboard components for displaying results

---

## Task 2: Bing/Copilot Integration
**Time**: 1 week | **Files**: 1 new, 4 modified

### Step 2.1: Research API (Day 1)

**What to do:**
1. Check Microsoft Bing Chat API documentation
2. Alternative: Use Bing Search API + extract Copilot responses
3. Get API credentials (may need Azure subscription)
4. Test one query manually

**Deliverable**: Working API access + example response

---

### Step 2.2: Create Bing Copilot Client (Days 2-4)

**File to create**: `lib/api/bing-copilot-client.ts`

**Follow same pattern as Google AI Overviews client:**

```typescript
import {
  BaseLLMClient,
  type QueryOptions,
  type LLMResponse,
  type LLMClientConfig,
  type Citation,
} from './llm-client-base';

export class BingCopilotClient extends BaseLLMClient {
  private static readonly API_URL = 'https://api.bing.microsoft.com/v7.0/chat'; // Adjust based on actual API

  constructor(apiKey: string, model: string = 'bing-copilot') {
    const config: LLMClientConfig = {
      apiKey,
      provider: 'bing-copilot',
      model,
      rateLimit: {
        requestsPerMinute: 50, // Adjust based on API limits
      },
    };
    super(config);
  }

  async query(prompt: string, options?: QueryOptions): Promise<LLMResponse> {
    // Implementation similar to Google AI Overviews
    // Adapt based on actual Bing Chat API structure
  }

  estimateCost(prompt: string, expectedOutputTokens?: number): number {
    // Implement based on Bing API pricing
  }
}
```

**What you need to do:**
1. Research actual Bing Chat API endpoint and structure
2. Implement `query()` method
3. Extract citations from Bing response
4. Calculate costs

---

### Step 2.3: Integrate (Day 5)

**Same steps as Google AI Overviews:**
1. Add 'bing-copilot' to `LLMProvider` type
2. Add to factory mappings
3. Add to API key management
4. Add to cost calculator

**Files to modify** (same as Task 1):
- `lib/api/llm-client-base.ts`
- `lib/api/llm-client-factory.ts`
- `app/actions/api-keys.ts`
- `lib/utils/cost-calculator.ts`

---

### Step 2.4: Verify GA4 Integration (Day 6)

**File to check**: `lib/services/ga4-integration-service.ts`

**What to verify:**
- Line 38-41 already has 'bing-chat' pattern
- Should already identify Copilot traffic
- Test with real GA4 data if available

**Action**: Likely no changes needed - just verify it works

---

### Step 2.5: Test (Day 7)

**Same testing as Task 1:**
- Manual query execution
- Batch processing
- Cost tracking
- AEO score integration

---

## Task 3: AI Browser Testing (Arc, Brave)
**Time**: 1.5 weeks | **Files**: 1-2 new, 3 modified

### Step 3.1: Research Approach (Days 1-3)

**What to research:**
1. Do Arc/Brave have public APIs? (Likely no)
2. Browser automation approach:
   - Puppeteer (Chrome automation)
   - Playwright (multi-browser)
   - Browserless.io (serverless-friendly)
3. How to access browser AI features programmatically

**Decision needed**: 
- Use browser automation (Puppeteer/Playwright)?
- Use external service (Browserless.io)?
- Separate worker deployment?

**Deliverable**: Decision on approach + test script

---

### Step 3.2: Create Browser Client (Days 4-7)

**File to create**: `lib/api/ai-browser-client.ts` (or separate files for each browser)

**If using Puppeteer**:

```typescript
import puppeteer from 'puppeteer';
import {
  BaseLLMClient,
  type QueryOptions,
  type LLMResponse,
  type LLMClientConfig,
  type Citation,
} from './llm-client-base';

export class ArcBrowserClient extends BaseLLMClient {
  constructor(apiKey: string, model: string = 'arc-browser') {
    const config: LLMClientConfig = {
      apiKey, // May not need API key for browser automation
      provider: 'arc-browser',
      model,
      rateLimit: {
        requestsPerMinute: 10, // Browser automation is slower
      },
    };
    super(config);
  }

  async query(prompt: string, options?: QueryOptions): Promise<LLMResponse> {
    await this.waitForRateLimit();
    const startTime = Date.now();

    // Launch browser
    const browser = await puppeteer.launch({
      headless: true,
    });

    try {
      const page = await browser.newPage();
      
      // Navigate to Arc browser AI interface
      // (You'll need to research the actual URL/interface)
      await page.goto('https://arc.net/...'); // Research actual URL
      
      // Submit query
      await page.type('#query-input', prompt);
      await page.click('#submit-button');
      
      // Wait for response
      await page.waitForSelector('.ai-response');
      
      // Extract response text
      const text = await page.$eval('.ai-response', el => el.textContent) || '';
      
      // Extract citations (adapt based on actual structure)
      const citations: Citation[] = await page.$$eval('.citation', (elements) => {
        return elements.map((el, index) => ({
          url: el.getAttribute('href') || '',
          domain: new URL(el.getAttribute('href') || '').hostname,
          title: el.textContent || '',
          position: index + 1,
        }));
      });

      const latencyMs = Date.now() - startTime;

      return {
        provider: 'arc-browser',
        text,
        tokensUsed: {
          input: Math.ceil(prompt.length / 4),
          output: Math.ceil(text.length / 4),
          total: Math.ceil((prompt.length + text.length) / 4),
        },
        cost: 0, // Browser automation has no API cost
        latencyMs,
        model: this.config.model,
        citations,
      };
    } finally {
      await browser.close();
    }
  }

  estimateCost(prompt: string, expectedOutputTokens?: number): number {
    return 0; // No API cost
  }
}
```

**What you need to do:**
1. Research actual browser AI interface URLs
2. Adapt selectors based on actual HTML structure
3. Handle errors gracefully
4. Consider using Browserless.io for serverless deployment

**Note**: This is more complex - may need separate worker or external service

---

### Step 3.3: Handle Serverless Constraints (Day 8)

**Problem**: Vercel doesn't support Puppeteer/Playwright natively

**Solutions:**
1. **Use Browserless.io** (recommended)
   - Sign up for account
   - Modify client to use Browserless.io API
   - Update connection string

2. **Separate Worker**
   - Deploy browser automation to separate service
   - Call via API

3. **Manual Testing Only**
   - Skip automation, use manual testing for now

**Action**: Choose approach and implement

---

### Step 3.4: Integrate (Day 9)

**Same integration steps as previous tasks:**
- Add provider type
- Add to factory
- Add to API keys (if needed)
- Add to cost calculator

---

### Step 3.5: Test (Days 10-11)

**Testing:**
- Test with both browsers (if implementing both)
- Verify citations extracted
- Test error handling
- Verify works in deployment environment

---

## Summary: What You're Actually Doing

### New Files to Create (3 files):
1. `lib/api/google-ai-overviews-client.ts` (~300 lines)
2. `lib/api/bing-copilot-client.ts` (~200 lines)
3. `lib/api/ai-browser-client.ts` (~400 lines) OR separate files for each browser

### Files to Modify (4 files, multiple times):
1. `lib/api/llm-client-base.ts` - Add provider types (3 additions, 1 line each)
2. `lib/api/llm-client-factory.ts` - Add factory cases (3 additions, ~15-20 lines each)
3. `app/actions/api-keys.ts` - Add provider support (3 additions, ~5 lines each)
4. `lib/utils/cost-calculator.ts` - Add pricing (3 additions, ~5 lines each)

### Total Code Changes:
- **New code**: ~900-1000 lines
- **Modified code**: ~100-150 lines
- **Total**: ~1000-1150 lines of code

### Time Breakdown:
- **Research & API setup**: 3-4 days
- **Client implementations**: 8-10 days
- **Integration**: 3 days
- **Testing**: 4-5 days
- **Total**: ~18-22 days (4-4.5 weeks)

---

## Quick Reference: File Locations

```
lib/api/
  ├── llm-client-base.ts          (MODIFY - add provider types)
  ├── llm-client-factory.ts       (MODIFY - add factory cases)
  ├── google-ai-overviews-client.ts (CREATE)
  ├── bing-copilot-client.ts      (CREATE)
  └── ai-browser-client.ts        (CREATE)

app/actions/
  └── api-keys.ts                 (MODIFY - add provider support)

lib/utils/
  └── cost-calculator.ts          (MODIFY - add pricing)
```

---

## Testing Checklist

After each task, verify:
- [ ] Provider appears in Settings → API Keys
- [ ] Can execute single query through new provider
- [ ] Citations are extracted and stored
- [ ] Costs are tracked correctly
- [ ] Batch processing works with new provider
- [ ] AEO Readiness Score includes new provider data
- [ ] Dashboard displays results correctly

---

## Common Issues & Solutions

1. **API response format different than expected**
   - Solution: Adapt interface and extraction logic

2. **Rate limiting issues**
   - Solution: Adjust `requestsPerMinute` in client config

3. **Citations not extracting**
   - Solution: Debug citation extraction logic, check actual API response

4. **Cost calculation wrong**
   - Solution: Verify pricing constants match actual API pricing

5. **Provider not appearing in UI**
   - Solution: Check all integration steps completed, clear cache

---

## Next Steps After Phase 1

Once Phase 1 is complete:
1. All 3 new providers working
2. Citations extracted correctly
3. Costs tracked
4. Integrated into AEO score

Then proceed to Phase 2 (Local Business Intelligence)