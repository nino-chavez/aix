/**
 * Topic Clustering Service
 *
 * Auto-clusters queries by semantic similarity using OpenAI embeddings.
 * Supports k-means, hierarchical, and manual clustering methods.
 */

import 'openai/shims/node';
import { createClient } from '@/lib/supabase/server';
import OpenAI from 'openai';

// ============================================================================
// Types
// ============================================================================

export type ClusterMethod = 'kmeans' | 'hierarchical' | 'manual' | 'ai_suggested';
export type TrendingDirection = 'up' | 'down' | 'stable';

export interface QueryTopic {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  emoji?: string;
  color?: string;
  is_auto_generated: boolean;
  cluster_method?: ClusterMethod;
  cluster_params?: Record<string, any>;
  query_count: number;
  total_citations: number;
  avg_citation_rate?: number;
  avg_opportunity_score?: number;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

export interface QueryEmbedding {
  id: string;
  query_id: string;
  query_text: string;
  embedding_model: string;
  embedding_dimensions: number;
  embedding_vector: number[];
  created_at: string;
}

export interface TopicAssignment {
  id: string;
  query_id: string;
  topic_id: string;
  confidence_score?: number;
  is_manual: boolean;
  assigned_by?: string;
  assigned_at: string;
  created_at: string;
}

export interface TopicMetrics {
  topic_id: string;
  topic_name: string;
  query_count: number;
  total_citations: number;
  avg_citation_rate?: number;
  trending_direction?: TrendingDirection;
}

export interface SimilarQuery {
  query_id: string;
  query_text: string;
  similarity: number;
}

// ============================================================================
// Service Class
// ============================================================================

export class TopicClusteringService {
  private openai: OpenAI;
  private embeddingModel = 'text-embedding-3-small';
  private embeddingDimensions = 1536;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY not configured');
    }
    this.openai = new OpenAI({ apiKey });
  }

  /**
   * Generate embedding for a query
   */
  async generateEmbedding(queryText: string): Promise<number[]> {
    try {
      const response = await this.openai.embeddings.create({
        model: this.embeddingModel,
        input: queryText,
      });

      return response.data[0].embedding;
    } catch (err) {
      console.error('Error generating embedding:', err);
      throw err;
    }
  }

  /**
   * Store query embedding
   */
  async storeEmbedding(
    queryId: string,
    queryText: string
  ): Promise<{ success: boolean; embedding?: QueryEmbedding; error?: string }> {
    try {
      const supabase = await createClient();

      // Check if embedding already exists
      const { data: existing } = await supabase
        .from('query_embeddings')
        .select('*')
        .eq('query_id', queryId)
        .eq('embedding_model', this.embeddingModel)
        .single();

      if (existing) {
        return { success: true, embedding: existing };
      }

      // Generate embedding
      const vector = await this.generateEmbedding(queryText);

      // Store embedding
      const { data, error } = await supabase
        .from('query_embeddings')
        .insert({
          query_id: queryId,
          query_text: queryText,
          embedding_model: this.embeddingModel,
          embedding_dimensions: this.embeddingDimensions,
          embedding_vector: JSON.stringify(vector), // Store as JSONB
        })
        .select()
        .single();

      if (error) {
        console.error('Error storing embedding:', error);
        return { success: false, error: error.message };
      }

      return { success: true, embedding: data };
    } catch (err) {
      console.error('Error storing embedding:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Generate embeddings for multiple queries in batch
   */
  async batchGenerateEmbeddings(
    queries: Array<{ id: string; query_text: string }>
  ): Promise<{ success: boolean; count?: number; error?: string }> {
    try {
      let successCount = 0;

      for (const query of queries) {
        const result = await this.storeEmbedding(query.id, query.query_text);
        if (result.success) {
          successCount++;
        }
      }

      return { success: true, count: successCount };
    } catch (err) {
      console.error('Error batch generating embeddings:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Find similar queries using cosine similarity
   */
  async findSimilarQueries(
    queryId: string,
    threshold: number = 0.7,
    limit: number = 10
  ): Promise<{ success: boolean; similar?: SimilarQuery[]; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase.rpc('find_similar_queries', {
        p_query_id: queryId,
        p_similarity_threshold: threshold,
        p_limit: limit,
      });

      if (error) {
        console.error('Error finding similar queries:', error);
        return { success: false, error: error.message };
      }

      return { success: true, similar: data || [] };
    } catch (err) {
      console.error('Error finding similar queries:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Create a new topic
   */
  async createTopic(params: {
    org_id: string;
    name: string;
    description?: string;
    emoji?: string;
    color?: string;
    is_auto_generated?: boolean;
    cluster_method?: ClusterMethod;
    cluster_params?: Record<string, any>;
    created_by?: string;
  }): Promise<{ success: boolean; topic?: QueryTopic; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from('query_topics')
        .insert({
          org_id: params.org_id,
          name: params.name,
          description: params.description,
          emoji: params.emoji,
          color: params.color,
          is_auto_generated: params.is_auto_generated ?? true,
          cluster_method: params.cluster_method,
          cluster_params: params.cluster_params,
          created_by: params.created_by,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating topic:', error);
        return { success: false, error: error.message };
      }

      return { success: true, topic: data };
    } catch (err) {
      console.error('Error creating topic:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Assign query to topic
   */
  async assignQueryToTopic(params: {
    query_id: string;
    topic_id: string;
    confidence_score?: number;
    is_manual?: boolean;
    assigned_by?: string;
  }): Promise<{ success: boolean; assignment?: TopicAssignment; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from('query_topic_assignments')
        .insert({
          query_id: params.query_id,
          topic_id: params.topic_id,
          confidence_score: params.confidence_score,
          is_manual: params.is_manual ?? false,
          assigned_by: params.assigned_by,
        })
        .select()
        .single();

      if (error) {
        console.error('Error assigning query to topic:', error);
        return { success: false, error: error.message };
      }

      return { success: true, assignment: data };
    } catch (err) {
      console.error('Error assigning query to topic:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Auto-cluster queries using k-means
   */
  async autoClusterQueries(params: {
    org_id: string;
    query_ids?: string[];
    num_clusters?: number;
  }): Promise<{ success: boolean; topics?: QueryTopic[]; error?: string }> {
    try {
      const supabase = await createClient();

      // Get queries with embeddings
      let embeddingsQuery = supabase
        .from('query_embeddings')
        .select(`
          id,
          query_id,
          query_text,
          embedding_vector,
          llm_queries!inner (
            org_id
          )
        `)
        .eq('llm_queries.org_id', params.org_id);

      if (params.query_ids && params.query_ids.length > 0) {
        embeddingsQuery = embeddingsQuery.in('query_id', params.query_ids);
      }

      const { data: embeddings, error: embeddingsError } = await embeddingsQuery;

      if (embeddingsError || !embeddings || embeddings.length === 0) {
        return { success: false, error: 'No embeddings found for queries' };
      }

      // Parse embedding vectors
      const vectors = embeddings.map((e: any) => ({
        query_id: e.query_id,
        query_text: e.query_text,
        vector: typeof e.embedding_vector === 'string'
          ? JSON.parse(e.embedding_vector)
          : e.embedding_vector,
      }));

      // Determine optimal number of clusters (default to sqrt of num queries)
      const numClusters = params.num_clusters || Math.ceil(Math.sqrt(vectors.length / 2));

      // Perform k-means clustering
      const clusters = this.kMeansClustering(vectors, numClusters);

      // Generate topic labels using Claude
      const topics: QueryTopic[] = [];

      for (let i = 0; i < clusters.length; i++) {
        const clusterQueries = clusters[i].map((v: any) => v.query_text);
        const label = await this.generateTopicLabel(clusterQueries);

        // Create topic
        const topicResult = await this.createTopic({
          org_id: params.org_id,
          name: label.name,
          description: label.description,
          emoji: label.emoji,
          color: this.getColorForIndex(i),
          is_auto_generated: true,
          cluster_method: 'kmeans',
          cluster_params: { num_clusters: numClusters },
        });

        if (topicResult.success && topicResult.topic) {
          topics.push(topicResult.topic);

          // Assign queries to topic
          for (const vector of clusters[i]) {
            await this.assignQueryToTopic({
              query_id: vector.query_id,
              topic_id: topicResult.topic.id,
              confidence_score: 0.8, // k-means doesn't provide probabilities
              is_manual: false,
            });
          }
        }
      }

      return { success: true, topics };
    } catch (err) {
      console.error('Error auto-clustering queries:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Simple k-means clustering implementation
   */
  private kMeansClustering(
    vectors: Array<{ query_id: string; query_text: string; vector: number[] }>,
    k: number,
    maxIterations: number = 100
  ): Array<Array<{ query_id: string; query_text: string; vector: number[] }>> {
    // Initialize centroids randomly
    const centroids = vectors
      .sort(() => Math.random() - 0.5)
      .slice(0, k)
      .map((v) => [...v.vector]);

    let assignments = new Array(vectors.length).fill(0);
    let converged = false;
    let iteration = 0;

    while (!converged && iteration < maxIterations) {
      // Assign each vector to nearest centroid
      const newAssignments = vectors.map((v) => {
        let minDist = Infinity;
        let minIndex = 0;

        for (let j = 0; j < k; j++) {
          const dist = this.euclideanDistance(v.vector, centroids[j]);
          if (dist < minDist) {
            minDist = dist;
            minIndex = j;
          }
        }

        return minIndex;
      });

      // Check for convergence
      converged = newAssignments.every((a, i) => a === assignments[i]);
      assignments = newAssignments;

      // Update centroids
      if (!converged) {
        for (let j = 0; j < k; j++) {
          const clusterVectors = vectors.filter((_, i) => assignments[i] === j);
          if (clusterVectors.length > 0) {
            centroids[j] = this.meanVector(clusterVectors.map((v) => v.vector));
          }
        }
      }

      iteration++;
    }

    // Group vectors by cluster
    const clusters: Array<Array<typeof vectors[0]>> = new Array(k).fill(null).map(() => []);
    vectors.forEach((v, i) => {
      clusters[assignments[i]].push(v);
    });

    return clusters.filter((c) => c.length > 0);
  }

  /**
   * Calculate Euclidean distance between two vectors
   */
  private euclideanDistance(a: number[], b: number[]): number {
    return Math.sqrt(a.reduce((sum, val, i) => sum + Math.pow(val - b[i], 2), 0));
  }

  /**
   * Calculate mean of vectors
   */
  private meanVector(vectors: number[][]): number[] {
    const dim = vectors[0].length;
    const mean = new Array(dim).fill(0);

    for (const vector of vectors) {
      for (let i = 0; i < dim; i++) {
        mean[i] += vector[i];
      }
    }

    return mean.map((val) => val / vectors.length);
  }

  /**
   * Generate topic label using Claude
   */
  private async generateTopicLabel(
    queries: string[]
  ): Promise<{ name: string; description: string; emoji: string }> {
    // For now, use simple heuristics (could enhance with Claude API call)
    const sampleQueries = queries.slice(0, 5);
    const commonWords = this.findCommonWords(sampleQueries);

    // Simple topic naming based on common words
    const name = commonWords.slice(0, 2).join(' ') || 'Miscellaneous';
    const description = `Topic covering queries about ${name.toLowerCase()}`;
    const emoji = this.getEmojiForTopic(name);

    return { name, description, emoji };
  }

  /**
   * Find common words in query list
   */
  private findCommonWords(queries: string[]): string[] {
    const wordCounts: Record<string, number> = {};
    const stopWords = new Set(['the', 'a', 'an', 'is', 'are', 'to', 'for', 'of', 'in', 'on', 'at', 'how', 'what', 'why', 'when', 'where', 'which', 'who']);

    queries.forEach((q) => {
      const words = q.toLowerCase().split(/\s+/);
      words.forEach((word) => {
        if (word.length > 3 && !stopWords.has(word)) {
          wordCounts[word] = (wordCounts[word] || 0) + 1;
        }
      });
    });

    return Object.entries(wordCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([word]) => word);
  }

  /**
   * Get emoji for topic based on keywords
   */
  private getEmojiForTopic(name: string): string {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('seo') || lowerName.includes('search')) return '🔍';
    if (lowerName.includes('content') || lowerName.includes('writing')) return '✍️';
    if (lowerName.includes('tools') || lowerName.includes('software')) return '🔧';
    if (lowerName.includes('marketing') || lowerName.includes('ads')) return '📊';
    if (lowerName.includes('analytics') || lowerName.includes('data')) return '📈';
    if (lowerName.includes('social') || lowerName.includes('media')) return '📱';
    if (lowerName.includes('email')) return '📧';
    if (lowerName.includes('design') || lowerName.includes('creative')) return '🎨';
    return '📁';
  }

  /**
   * Get color for cluster index
   */
  private getColorForIndex(index: number): string {
    const colors = [
      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16'
    ];
    return colors[index % colors.length];
  }

  /**
   * Get topic metrics
   */
  async getTopicMetrics(
    orgId: string
  ): Promise<{ success: boolean; metrics?: TopicMetrics[]; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase.rpc('get_topic_metrics', {
        p_org_id: orgId,
      });

      if (error) {
        console.error('Error getting topic metrics:', error);
        return { success: false, error: error.message };
      }

      return { success: true, metrics: data || [] };
    } catch (err) {
      console.error('Error getting topic metrics:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const topicClusteringService = new TopicClusteringService();
