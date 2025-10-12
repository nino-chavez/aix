# Model Configuration System

## Overview

The AIQ application now supports configurable LLM model selection per feature and organization. This allows users to:

- Choose different models for different AI features
- Optimize for cost vs. performance per use case
- Use models based on available API keys
- Set organization-wide defaults

## Architecture

### Database Schema

#### `model_configurations` Table
Stores per-organization model preferences:

```sql
- org_id: Organization identifier
- query_generation_model: Model for URL-based query generation
- narrative_extraction_model: Model for narrative extraction
- brand_analysis_model: Model for brand mention analysis
- query_recommendations_model: Model for AI query suggestions
- nl_query_parsing_model: Model for natural language parsing
- prompt_quality_model: Model for prompt quality assessment
- default_model: Fallback model (default: claude-sonnet-4-5-20250929)
```

#### `available_models` Table
Registry of available LLM models with capabilities and pricing:

- Model metadata (provider, name, description)
- Feature support flags
- Pricing information (per 1M tokens)
- Active/recommended status

### Service Layer

#### ModelConfigurationService

Located at: `lib/services/model-configuration-service.ts`

**Key Methods:**

```typescript
// Get model for a specific feature
static async getModelForFeature(
  orgId: string,
  feature: FeatureType
): Promise<string>

// Get organization's configuration
static async getConfiguration(
  orgId: string
): Promise<ModelConfiguration | null>

// Get available models (with API key status)
static async getAvailableModels(
  orgId: string
): Promise<AvailableModel[]>

// Update feature model
static async updateFeatureModel(
  orgId: string,
  feature: FeatureType | 'default',
  modelId: string
): Promise<boolean>

// Reset feature to default
static async resetFeatureToDefault(
  orgId: string,
  feature: FeatureType
): Promise<boolean>
```

## Available Models

### Anthropic Claude

**Premium Performance:**
- **claude-sonnet-4-5-20250929** ⭐ (Recommended)
  - Latest Claude model, best overall performance
  - $3/1M input, $15/1M output tokens

- **claude-3-7-sonnet-20250219** ⭐ (Recommended)
  - Newest Claude 3 generation with enhanced capabilities
  - $3/1M input, $15/1M output tokens

**Fast & Efficient:**
- **claude-3-5-haiku-20241022** ⭐ (Recommended for high-volume)
  - Fast and efficient - ideal for query generation
  - $0.80/1M input, $4/1M output tokens
  - **Best for:** Query generation, parsing, high-volume tasks

**Other Options:**
- **claude-3-5-sonnet-20250110** - Balanced performance ($3/$15)
- **claude-3-opus-20240229** - Most capable but expensive ($15/$75)
- **claude-3-haiku-20240307** - Very affordable ($0.25/$1.25)

### OpenAI

**Latest & Greatest:**
- **gpt-4o-2024-11-20** ⭐ (Recommended)
  - Latest GPT-4o with improved performance
  - $2.50/1M input, $10/1M output tokens

- **gpt-4o-mini** ⭐ (Recommended for cost optimization)
  - Fast and affordable - great for high volume
  - $0.15/1M input, $0.60/1M output tokens
  - **Best for:** Query generation, classification, extraction

**Reasoning Models:**
- **o1** - Advanced reasoning model ($15/$60)
  - Best for complex problem solving, analysis
- **o1-mini** - Efficient reasoning ($3/$12)
  - Good for STEM tasks, structured analysis

**Other Options:**
- **gpt-4o** - Previous GPT-4o version ($5/$15)
- **gpt-4-turbo** - Older GPT-4 variant ($10/$30)

### Google Gemini

**Latest Models:**
- **gemini-2.0-flash-exp** ⭐ (Experimental - Free!)
  - Latest Gemini with multimodal capabilities
  - Free during experimental phase
  - **Best for:** Testing, development, cost optimization

- **gemini-1.5-pro-002** ⭐ (Recommended)
  - Latest Gemini 1.5 Pro version
  - $1.25/1M input, $5/1M output tokens

- **gemini-1.5-flash-002** ⭐ (Recommended for speed)
  - Latest fast Gemini variant
  - $0.075/1M input, $0.30/1M output tokens
  - **Best for:** Fast processing, high-volume tasks

**Other Options:**
- **gemini-1.5-pro** - Previous Pro version ($1.25/$5)
- **gemini-1.5-flash** - Previous Flash version ($0.075/$0.30)
- **gemini-1.5-flash-8b** - Ultra-fast lightweight ($0.0375/$0.15)

### Perplexity

**With Real-Time Search:**
- **llama-3.1-sonar-large-128k-online** ⭐ (Recommended)
  - Best for current information and real-time data
  - $3/1M input, $15/1M output tokens

- **llama-3.1-sonar-small-128k-online** ⭐ (Recommended for cost)
  - Fast with real-time search
  - $0.20/1M input, $1/1M output tokens

**Other Options:**
- **llama-3.1-sonar-huge-128k-online** - Most capable ($5/$15)

## Feature Types

| Feature | Description | Use Case |
|---------|-------------|----------|
| `query_generation` | Generate search queries from URLs | May benefit from faster/cheaper models |
| `narrative_extraction` | Extract narratives from content | Requires strong reasoning |
| `brand_analysis` | Analyze brand mentions | Pattern recognition |
| `query_recommendations` | AI-powered query suggestions | Benefits from latest models |
| `nl_query_parsing` | Parse natural language to filters | Structured output generation |
| `prompt_quality` | Assess prompt quality | Evaluation and scoring |

## Integration Example

### Updating a Service to Use Configuration

```typescript
import { ModelConfigurationService } from './model-configuration-service';

export class MyAIService {
  async processWithAI(orgId: string, input: string) {
    // Get configured model for this feature
    const model = await ModelConfigurationService.getModelForFeature(
      orgId,
      'query_generation'
    );

    // Use the model
    const response = await this.llmClient.messages.create({
      model,  // Uses org's configured model
      messages: [{ role: 'user', content: input }],
    });

    return response;
  }
}
```

### Example: Updated Services

✅ **prompt-query-generation-service.ts**
- Now uses `ModelConfigurationService.getModelForFeature(orgId, 'query_generation')`
- Falls back to default if no configuration found

## Migration Path

### 1. Run Migration
```bash
cd apps/aiq
npx supabase migration up
```

This will:
- Create `model_configurations` table
- Create `available_models` table
- Seed available models
- Create default configurations for existing orgs
- Add helper functions

### 2. Update Remaining Services

Services that need updating:
- ✅ `prompt-query-generation-service.ts` (DONE)
- ⏳ `narrative-service.ts`
- ⏳ `brand-mention-service.ts`
- ⏳ `query-recommendation-service.ts`
- ⏳ `nl-query-parser-service.ts`
- ⏳ `prompt-quality-service.ts`

Pattern for each service:

```typescript
// 1. Import the service
import { ModelConfigurationService } from './model-configuration-service';

// 2. Get the model before API call
const model = await ModelConfigurationService.getModelForFeature(
  orgId,
  'feature_name'  // Use appropriate feature type
);

// 3. Use the model in API call
const response = await this.anthropic.messages.create({
  model,  // Instead of hardcoded 'claude-sonnet-4-5-20250929'
  // ... other params
});
```

### 3. Build UI (Next Step)

Create settings page at `/settings/models` with:
- List of features with current model selection
- Dropdown to select model per feature
- Indicator showing which models have API keys configured
- Cost comparison
- Recommended models highlighted
- Reset to default button

## Database Functions

### `get_model_for_feature(p_org_id, p_feature)`
Returns the configured model for a feature, with fallback to default.

### `get_available_models_for_org(p_org_id)`
Returns all available models with indication of which ones the org has API keys for.

### `update_model_configuration(p_org_id, p_feature, p_model_id)`
Updates the model configuration for a specific feature.

## Cost Optimization Strategies

### Recommended Model Selection by Feature

#### Query Generation (High Volume)
**Recommended:** `claude-3-5-haiku-20241022` or `gpt-4o-mini` or `gemini-1.5-flash-002`
- These are fast, cheap, and produce good quality queries
- Haiku: $0.80/$4 per 1M tokens
- GPT-4o Mini: $0.15/$0.60 per 1M tokens
- Gemini Flash: $0.075/$0.30 per 1M tokens

#### Narrative Extraction (Complex Reasoning)
**Recommended:** `claude-sonnet-4-5-20250929` or `gpt-4o-2024-11-20`
- Requires strong reasoning to identify themes and narratives
- Worth the premium for accuracy
- Claude 4.5: $3/$15 per 1M tokens
- GPT-4o: $2.50/$10 per 1M tokens

#### Brand Analysis (Pattern Recognition)
**Recommended:** `claude-3-5-haiku-20241022` or `gemini-1.5-flash-002`
- Pattern matching doesn't need premium models
- Haiku excels at structured extraction
- Very cost-effective

#### Query Recommendations (Latest Models)
**Recommended:** `claude-sonnet-4-5-20250929` or `gpt-4o-2024-11-20`
- Benefits from latest model capabilities
- User-facing feature worth investing in

#### Natural Language Parsing (Structured Output)
**Recommended:** `claude-3-5-haiku-20241022` or `gpt-4o-mini`
- Structured extraction works well with smaller models
- Very predictable output format

#### Prompt Quality Assessment (Evaluation)
**Recommended:** `claude-3-7-sonnet-20250219` or `o1-mini`
- Benefits from reasoning capabilities
- O1-mini good for analytical evaluation

### Cost Comparison Examples

**High-Volume Configuration (Cost Optimized):**
```
Query Generation: claude-3-5-haiku-20241022 ($0.80/$4)
Narrative Extraction: gemini-1.5-flash-002 ($0.075/$0.30)
Brand Analysis: claude-3-5-haiku-20241022 ($0.80/$4)
Query Recommendations: gpt-4o-mini ($0.15/$0.60)
NL Query Parsing: gpt-4o-mini ($0.15/$0.60)
Prompt Quality: claude-3-5-haiku-20241022 ($0.80/$4)

Estimated cost for 1000 queries: ~$5-10
```

**Premium Configuration (Quality Optimized):**
```
Query Generation: claude-3-5-haiku-20241022 ($0.80/$4)
Narrative Extraction: claude-sonnet-4-5-20250929 ($3/$15)
Brand Analysis: gpt-4o-2024-11-20 ($2.50/$10)
Query Recommendations: claude-sonnet-4-5-20250929 ($3/$15)
NL Query Parsing: claude-3-5-haiku-20241022 ($0.80/$4)
Prompt Quality: o1-mini ($3/$12)

Estimated cost for 1000 queries: ~$20-40
```

**Balanced Configuration (Recommended):**
```
Query Generation: claude-3-5-haiku-20241022 ($0.80/$4)
Narrative Extraction: claude-sonnet-4-5-20250929 ($3/$15)
Brand Analysis: claude-3-5-haiku-20241022 ($0.80/$4)
Query Recommendations: gpt-4o-2024-11-20 ($2.50/$10)
NL Query Parsing: gpt-4o-mini ($0.15/$0.60)
Prompt Quality: claude-3-5-haiku-20241022 ($0.80/$4)

Estimated cost for 1000 queries: ~$10-20
```

### General Optimization Tips

1. **Start with cheaper models** - Test with Haiku/Mini/Flash first
2. **Upgrade selectively** - Only use premium models where you see quality issues
3. **Monitor costs** - Track spending per feature to identify optimization opportunities
4. **Use experimental models** - Gemini 2.0 Flash is currently free!
5. **Batch where possible** - Some features can process multiple items per call

## Security

- Model configurations are organization-scoped
- RLS policies ensure users only see/edit their org's config
- API keys remain encrypted and separate from model config
- Model availability tied to configured API keys

## Testing

```typescript
// Test getting a model for a feature
const model = await ModelConfigurationService.getModelForFeature(
  'org-id',
  'query_generation'
);
console.log(model); // 'claude-sonnet-4-5-20250929'

// Test getting available models
const models = await ModelConfigurationService.getAvailableModels('org-id');
console.log(models); // Array of models with has_api_key flag

// Test updating configuration
await ModelConfigurationService.updateFeatureModel(
  'org-id',
  'query_generation',
  'gpt-4o-mini'
);
```

## Future Enhancements

1. **Per-user overrides** - Allow individual users to override org defaults
2. **A/B testing** - Test different models for same feature
3. **Auto-optimization** - Automatically select best model based on performance metrics
4. **Budget controls** - Set spending limits per model/feature
5. **Model analytics** - Track which models perform best for different use cases
6. **Custom models** - Support for custom fine-tuned models

## Troubleshooting

### Model not working?
1. Check if org has API key for that provider
2. Verify model is in `available_models` table
3. Check model ID matches exactly

### Feature using wrong model?
1. Check `model_configurations` table for org
2. Verify feature-specific model is set
3. Check default_model fallback

### Cost higher than expected?
1. Review model pricing in `available_models`
2. Check which models are configured per feature
3. Consider switching high-volume features to cheaper models

## Summary

The model configuration system provides:
- ✅ Flexibility - Choose models per feature
- ✅ Cost optimization - Use cheap models where appropriate
- ✅ Performance tuning - Use best models for critical features
- ✅ Easy migration - Defaults work out of the box
- ✅ Extensible - Easy to add new models and features
