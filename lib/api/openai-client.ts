/**
 * OpenAI Embeddings Client for journey classification and deduplication
 */

import 'openai/shims/node';
import OpenAI from 'openai';

export interface EmbeddingResponse {
  embedding: number[];
  tokensUsed: number;
  cost: number;
}

export class OpenAIEmbeddingsClient {
  private client: OpenAI;
  private model: string;

  // Pricing for text-embedding-3-small (as of 2025)
  private static readonly PRICING = {
    costPer1M: 0.02, // $0.02 per 1M tokens
  };

  constructor(apiKey: string, model: string = 'text-embedding-3-small') {
    this.client = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: process.env.NODE_ENV === 'test',
    });
    this.model = model;
  }

  /**
   * Generate embedding for a single text
   */
  async embed(text: string): Promise<EmbeddingResponse> {
    try {
      const response = await this.client.embeddings.create({
        model: this.model,
        input: text,
      });

      const embedding = response.data[0].embedding;
      const tokensUsed = response.usage.total_tokens;
      const cost = this.calculateCost(tokensUsed);

      return {
        embedding,
        tokensUsed,
        cost,
      };
    } catch (error) {
      throw new Error(
        `OpenAI embeddings call failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Generate embeddings for multiple texts (batch)
   */
  async batchEmbed(texts: string[]): Promise<EmbeddingResponse[]> {
    try {
      const response = await this.client.embeddings.create({
        model: this.model,
        input: texts,
      });

      return response.data.map((item) => {
        // Estimate tokens per text (total / count)
        const tokensUsed = Math.ceil(response.usage.total_tokens / texts.length);
        const cost = this.calculateCost(tokensUsed);

        return {
          embedding: item.embedding,
          tokensUsed,
          cost,
        };
      });
    } catch (error) {
      throw new Error(
        `OpenAI batch embeddings call failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Calculate cosine similarity between two embeddings
   */
  static cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Embeddings must have the same dimension');
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      magnitudeA += a[i] * a[i];
      magnitudeB += b[i] * b[i];
    }

    const magnitude = Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);
    return magnitude === 0 ? 0 : dotProduct / magnitude;
  }

  /**
   * Calculate cost based on token usage
   */
  private calculateCost(tokens: number): number {
    return (tokens / 1_000_000) * OpenAIEmbeddingsClient.PRICING.costPer1M;
  }

  /**
   * Get pricing information
   */
  static getPricing() {
    return OpenAIEmbeddingsClient.PRICING;
  }
}

/**
 * Helper function to get embeddings for query deduplication
 * Returns just the embedding vectors (no metadata)
 */
export async function getOpenAIEmbeddings(texts: string[]): Promise<number[][]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is not set');
  }

  const client = new OpenAIEmbeddingsClient(apiKey);
  const responses = await client.batchEmbed(texts);

  return responses.map((r) => r.embedding);
}
