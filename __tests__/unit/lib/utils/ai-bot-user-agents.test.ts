/**
 * Unit tests for AI Bot User Agent Detection
 * Feature 6: AI Crawler Analytics
 */

import { describe, it, expect } from '@jest/globals';
import {
  getBotUserAgent,
  getAllAIBotTypes,
  getAllAIBots,
  detectBotType,
  isAIBot,
  getBotUserAgentString,
} from '@/lib/utils/ai-bot-user-agents';

describe('AI Bot User Agent Detection', () => {
  describe('getBotUserAgent', () => {
    it('should get GPTBot configuration', () => {
      const gptbot = getBotUserAgent('gptbot');

      expect(gptbot).toBeDefined();
      expect(gptbot?.botType).toBe('gptbot');
      expect(gptbot?.botName).toBe('OpenAI GPTBot');
      expect(gptbot?.robotsTxtUserAgent).toBe('GPTBot');
    });

    it('should get ClaudeBot configuration', () => {
      const claudebot = getBotUserAgent('claudebot');

      expect(claudebot).toBeDefined();
      expect(claudebot?.botType).toBe('claudebot');
      expect(claudebot?.botName).toBe('Anthropic ClaudeBot');
    });

    it('should return undefined for unknown bot type', () => {
      const unknownBot = getBotUserAgent('unknownbot' as any);
      expect(unknownBot).toBeUndefined();
    });
  });

  describe('getAllAIBotTypes', () => {
    it('should return all bot types', () => {
      const botTypes = getAllAIBotTypes();

      expect(botTypes.length).toBeGreaterThan(0);
      expect(botTypes).toContain('gptbot');
      expect(botTypes).toContain('claudebot');
      expect(botTypes).toContain('googlebot');
      expect(botTypes).toContain('perplexitybot');
    });
  });

  describe('getAllAIBots', () => {
    it('should return all bot configurations', () => {
      const bots = getAllAIBots();

      expect(bots.length).toBeGreaterThan(0);
      expect(bots.every((bot) => bot.botType && bot.botName && bot.robotsTxtUserAgent)).toBe(true);
    });
  });

  describe('detectBotType', () => {
    it('should detect GPTBot from user agent', () => {
      const userAgent =
        'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.0)';
      const botType = detectBotType(userAgent);

      expect(botType).toBe('gptbot');
    });

    it('should detect ClaudeBot from user agent', () => {
      const userAgent =
        'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0)';
      const botType = detectBotType(userAgent);

      expect(botType).toBe('claudebot');
    });

    it('should detect Googlebot from user agent', () => {
      const userAgent = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
      const botType = detectBotType(userAgent);

      expect(botType).toBe('googlebot');
    });

    it('should detect PerplexityBot from user agent', () => {
      const userAgent =
        'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0)';
      const botType = detectBotType(userAgent);

      expect(botType).toBe('perplexitybot');
    });

    it('should be case-insensitive', () => {
      const userAgent = 'mozilla/5.0 (compatible; gptbot/1.0)';
      const botType = detectBotType(userAgent);

      expect(botType).toBe('gptbot');
    });

    it('should return null for non-bot user agent', () => {
      const userAgent =
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36';
      const botType = detectBotType(userAgent);

      expect(botType).toBeNull();
    });
  });

  describe('isAIBot', () => {
    it('should return true for AI bot user agents', () => {
      expect(isAIBot('Mozilla/5.0 (compatible; GPTBot/1.0)')).toBe(true);
      expect(isAIBot('Mozilla/5.0 (compatible; ClaudeBot/1.0)')).toBe(true);
      expect(isAIBot('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    });

    it('should return false for regular browser user agents', () => {
      expect(
        isAIBot(
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        )
      ).toBe(false);
      expect(
        isAIBot(
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        )
      ).toBe(false);
    });
  });

  describe('getBotUserAgentString', () => {
    it('should return realistic user agent string for GPTBot', () => {
      const userAgent = getBotUserAgentString('gptbot');

      expect(userAgent).toContain('GPTBot');
      expect(userAgent).toContain('Mozilla/5.0');
    });

    it('should return realistic user agent string for ClaudeBot', () => {
      const userAgent = getBotUserAgentString('claudebot');

      expect(userAgent).toContain('ClaudeBot');
      expect(userAgent).toContain('Mozilla/5.0');
    });

    it('should return realistic user agent string for Googlebot', () => {
      const userAgent = getBotUserAgentString('googlebot');

      expect(userAgent).toContain('Googlebot');
      expect(userAgent).toContain('compatible');
    });

    it('should return realistic user agent string for PerplexityBot', () => {
      const userAgent = getBotUserAgentString('perplexitybot');

      expect(userAgent).toContain('PerplexityBot');
      expect(userAgent).toContain('Mozilla/5.0');
    });

    it('should return empty string for unknown bot type', () => {
      const userAgent = getBotUserAgentString('unknownbot' as any);
      expect(userAgent).toBe('');
    });
  });
});
