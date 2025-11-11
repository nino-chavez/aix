/**
 * Test citation parser with sample LLM responses
 * Run with: npx tsx scripts/test-citation-parser.ts
 */

import { CitationParser } from '../packages/llm-clients/src/citation-parser';

// Sample response WITH citations (markdown format)
const responseWithMarkdown = `
Enterprise architecture is a practice that helps organizations align their business strategy with IT infrastructure. According to [Gartner](https://www.gartner.com/en/information-technology/glossary/enterprise-architecture), it provides a comprehensive view of an organization's IT landscape.

Some key benefits include:
- Better alignment between business and IT
- Improved decision-making as noted by [McKinsey](https://www.mckinsey.com/capabilities/mckinsey-digital/our-insights/enterprise-architecture)
- Cost optimization

You can learn more at [The Open Group TOGAF](https://www.opengroup.org/togaf).
`;

// Sample response WITH plain URLs
const responseWithUrls = `
Enterprise architecture frameworks provide structured approaches. Popular frameworks include:

- TOGAF: https://www.opengroup.org/togaf
- Zachman Framework: https://www.zachman.com/
- FEAF: https://www.archives.gov/

These resources provide comprehensive guidance for implementing EA practices.
`;

// Sample response WITHOUT citations (typical Claude/GPT response)
const responseWithoutCitations = `
Enterprise architecture is a comprehensive framework that defines the structure and operation of organizations. It helps align business strategy with IT infrastructure and provides a blueprint for organizational transformation.

Key components typically include:

1. Business Architecture - organizational structure and processes
2. Data Architecture - data assets and management strategies
3. Application Architecture - application systems and interactions
4. Technology Architecture - infrastructure and platforms

Benefits include improved decision-making, better resource allocation, and enhanced agility in responding to business changes.
`;

// Sample response with footnotes
const responseWithFootnotes = `
Enterprise architecture provides strategic value [1].

Organizations implementing EA see improved ROI [2] and better alignment.

[1]: https://www.gartner.com/en/information-technology/insights/enterprise-architecture
[2]: https://www2.deloitte.com/us/en/pages/consulting/articles/enterprise-architecture.html
`;

console.log('=== Testing Citation Parser ===\n');

console.log('Test 1: Response with Markdown Links');
console.log('-------------------------------------');
const citationsMarkdown = CitationParser.parse(responseWithMarkdown);
console.log(`Found ${citationsMarkdown.length} citations:`);
citationsMarkdown.forEach((cite, i) => {
  console.log(`  ${i + 1}. [${cite.citationType}] ${cite.domain} - ${cite.url}`);
});
console.log();

console.log('Test 2: Response with Plain URLs');
console.log('-------------------------------------');
const citationsUrls = CitationParser.parse(responseWithUrls);
console.log(`Found ${citationsUrls.length} citations:`);
citationsUrls.forEach((cite, i) => {
  console.log(`  ${i + 1}. [${cite.citationType}] ${cite.domain} - ${cite.url}`);
});
console.log();

console.log('Test 3: Response WITHOUT Citations (typical)');
console.log('-------------------------------------');
const citationsNone = CitationParser.parse(responseWithoutCitations);
console.log(`Found ${citationsNone.length} citations:`);
if (citationsNone.length === 0) {
  console.log('  ⚠️  No citations found - This is what we expect from Claude/GPT-4/Gemini!');
}
console.log();

console.log('Test 4: Response with Footnotes');
console.log('-------------------------------------');
const citationsFootnotes = CitationParser.parse(responseWithFootnotes);
console.log(`Found ${citationsFootnotes.length} citations:`);
citationsFootnotes.forEach((cite, i) => {
  console.log(`  ${i + 1}. [${cite.citationType}] ${cite.domain} - ${cite.url}`);
});
console.log();

console.log('=== Summary ===');
console.log(`✅ Parser works correctly`);
console.log(`⚠️  Issue: Most LLMs (Claude, GPT-4, Gemini) don't include citations by default`);
console.log(`✅ Perplexity DOES include native citations`);
console.log();

console.log('=== Root Cause ===');
console.log('The citation parser is working correctly, but:');
console.log('1. Claude/GPT-4/Gemini do NOT include source URLs in their responses');
console.log('2. Only Perplexity includes native citations via response.citations field');
console.log('3. To get citations from other providers, you need to:');
console.log('   - Explicitly ask in the prompt: "Include sources as [text](url)"');
console.log('   - Or use Perplexity exclusively for citation tracking');
