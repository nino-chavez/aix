/**
 * AI Bot User Agent Detection
 *
 * Defines user agent patterns and robots.txt identifiers for AI bots
 */

import type { AIBotType, BotUserAgent } from '@/types/crawler-analytics';

/**
 * AI bot user agent configurations
 */
export const AI_BOT_USER_AGENTS: BotUserAgent[] = [
  {
    botType: 'gptbot',
    botName: 'OpenAI GPTBot',
    userAgentPatterns: ['GPTBot', 'ChatGPT-User'],
    robotsTxtUserAgent: 'GPTBot',
    documentation: 'https://platform.openai.com/docs/gptbot',
  },
  {
    botType: 'claudebot',
    botName: 'Anthropic ClaudeBot',
    userAgentPatterns: ['Claude-Web', 'ClaudeBot'],
    robotsTxtUserAgent: 'ClaudeBot',
    documentation: 'https://support.anthropic.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler',
  },
  {
    botType: 'googlebot',
    botName: 'Google Googlebot',
    userAgentPatterns: ['Googlebot', 'Googlebot-Image', 'Googlebot-News', 'Googlebot-Video'],
    robotsTxtUserAgent: 'Googlebot',
    documentation: 'https://developers.google.com/search/docs/crawling-indexing/googlebot',
  },
  {
    botType: 'bingbot',
    botName: 'Microsoft BingBot',
    userAgentPatterns: ['bingbot', 'msnbot', 'BingPreview'],
    robotsTxtUserAgent: 'Bingbot',
    documentation: 'https://www.bing.com/webmasters/help/which-crawlers-does-bing-use-8c184ec0',
  },
  {
    botType: 'perplexitybot',
    botName: 'Perplexity PerplexityBot',
    userAgentPatterns: ['PerplexityBot'],
    robotsTxtUserAgent: 'PerplexityBot',
    documentation: 'https://docs.perplexity.ai/docs/perplexitybot',
  },
  {
    botType: 'anthropic-ai',
    botName: 'Anthropic AI Crawler',
    userAgentPatterns: ['anthropic-ai'],
    robotsTxtUserAgent: 'anthropic-ai',
    documentation: 'https://support.anthropic.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler',
  },
  {
    botType: 'cohere-ai',
    botName: 'Cohere AI Bot',
    userAgentPatterns: ['cohere-ai'],
    robotsTxtUserAgent: 'cohere-ai',
    documentation: 'https://docs.cohere.com/docs/web-search',
  },
  {
    botType: 'diffbot',
    botName: 'Diffbot Crawler',
    userAgentPatterns: ['Diffbot'],
    robotsTxtUserAgent: 'Diffbot',
    documentation: 'https://www.diffbot.com/about/',
  },
];

/**
 * Get bot configuration by bot type
 */
export function getBotUserAgent(botType: AIBotType): BotUserAgent | undefined {
  return AI_BOT_USER_AGENTS.find((bot) => bot.botType === botType);
}

/**
 * Get all AI bot types
 */
export function getAllAIBotTypes(): AIBotType[] {
  return AI_BOT_USER_AGENTS.map((bot) => bot.botType);
}

/**
 * Get all AI bot configurations
 */
export function getAllAIBots(): BotUserAgent[] {
  return AI_BOT_USER_AGENTS;
}

/**
 * Detect bot type from user agent string
 */
export function detectBotType(userAgent: string): AIBotType | null {
  const normalizedUserAgent = userAgent.toLowerCase();

  for (const bot of AI_BOT_USER_AGENTS) {
    for (const pattern of bot.userAgentPatterns) {
      if (normalizedUserAgent.includes(pattern.toLowerCase())) {
        return bot.botType;
      }
    }
  }

  return null;
}

/**
 * Check if user agent is an AI bot
 */
export function isAIBot(userAgent: string): boolean {
  return detectBotType(userAgent) !== null;
}

/**
 * Get full user agent string for a bot type (for testing)
 */
export function getBotUserAgentString(botType: AIBotType): string {
  const bot = getBotUserAgent(botType);

  if (!bot) {
    return '';
  }

  // Return primary user agent pattern
  const primaryPattern = bot.userAgentPatterns[0];

  // Construct a realistic user agent string
  switch (botType) {
    case 'gptbot':
      return `Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ${primaryPattern}/1.0; +https://openai.com/gptbot)`;

    case 'claudebot':
      return `Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ${primaryPattern}/1.0; +https://www.anthropic.com)`;

    case 'googlebot':
      return `Mozilla/5.0 (compatible; ${primaryPattern}/2.1; +http://www.google.com/bot.html)`;

    case 'bingbot':
      return `Mozilla/5.0 (compatible; ${primaryPattern}/2.0; +http://www.bing.com/bingbot.htm)`;

    case 'perplexitybot':
      return `Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ${primaryPattern}/1.0; +https://perplexity.ai/bot)`;

    case 'anthropic-ai':
      return `${primaryPattern}/1.0`;

    case 'cohere-ai':
      return `${primaryPattern}/1.0`;

    case 'diffbot':
      return `${primaryPattern}/2.0 (+http://www.diffbot.com)`;

    default:
      return primaryPattern;
  }
}
