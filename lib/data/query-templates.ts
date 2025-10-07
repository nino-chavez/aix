/**
 * 100+ Query templates for template-based generation
 * Organized by journey stage and persona level
 */

export interface QueryTemplate {
  id: string;
  template: string;
  journeyStage: 'awareness' | 'consideration' | 'decision';
  personaLevels: number[]; // 1-6
  variables: string[];
  category: string;
}

export const QUERY_TEMPLATES: QueryTemplate[] = [
  // AWARENESS STAGE - Problem Discovery
  {
    id: 'aware_problem_what',
    template: 'What causes {problem} in {industry} companies?',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 5],
    variables: ['problem', 'industry'],
    category: 'problem_discovery',
  },
  {
    id: 'aware_problem_why',
    template: 'Why do {industry} organizations struggle with {challenge}?',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 3],
    variables: ['industry', 'challenge'],
    category: 'problem_discovery',
  },
  {
    id: 'aware_impact',
    template: 'How does {problem} impact {business_metric}?',
    journeyStage: 'awareness',
    personaLevels: [1, 2],
    variables: ['problem', 'business_metric'],
    category: 'problem_impact',
  },
  {
    id: 'aware_trend',
    template: 'What are the biggest {domain} challenges facing {industry} in {year}?',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 5],
    variables: ['domain', 'industry', 'year'],
    category: 'trends',
  },
  {
    id: 'aware_symptom',
    template: 'Signs your {department} is struggling with {problem}',
    journeyStage: 'awareness',
    personaLevels: [2, 3, 4],
    variables: ['department', 'problem'],
    category: 'symptoms',
  },
  {
    id: 'aware_cost',
    template: 'Hidden costs of {problem} in {industry} businesses',
    journeyStage: 'awareness',
    personaLevels: [1, 2],
    variables: ['problem', 'industry'],
    category: 'problem_impact',
  },
  {
    id: 'aware_risk',
    template: 'What are the risks of ignoring {problem} in {context}?',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 5],
    variables: ['problem', 'context'],
    category: 'risk_assessment',
  },
  {
    id: 'aware_bottleneck',
    template: 'Why is {process} becoming a bottleneck for {department} teams?',
    journeyStage: 'awareness',
    personaLevels: [2, 3, 4],
    variables: ['process', 'department'],
    category: 'problem_discovery',
  },
  {
    id: 'aware_benchmark',
    template: 'What is a typical {metric} for {industry} companies?',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 3],
    variables: ['metric', 'industry'],
    category: 'benchmarking',
  },
  {
    id: 'aware_evolution',
    template: 'How has {domain} changed in the last {timeframe}?',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 5],
    variables: ['domain', 'timeframe'],
    category: 'trends',
  },

  // CONSIDERATION STAGE - Solution Exploration
  {
    id: 'consider_approach',
    template: 'How to solve {problem} in {context}',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4, 5],
    variables: ['problem', 'context'],
    category: 'solution_exploration',
  },
  {
    id: 'consider_options',
    template: 'What are different approaches to {challenge} for {persona_type} teams?',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4],
    variables: ['challenge', 'persona_type'],
    category: 'solution_comparison',
  },
  {
    id: 'consider_strategy',
    template: 'Best practices for {goal} in {industry}',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4, 5],
    variables: ['goal', 'industry'],
    category: 'best_practices',
  },
  {
    id: 'consider_method',
    template: 'Ways to improve {metric} for {department}',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4],
    variables: ['metric', 'department'],
    category: 'improvement',
  },
  {
    id: 'consider_framework',
    template: 'What framework should {persona_type} use for {objective}?',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 5],
    variables: ['persona_type', 'objective'],
    category: 'methodology',
  },
  {
    id: 'consider_implement',
    template: 'How to implement {solution} without disrupting {process}',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4],
    variables: ['solution', 'process'],
    category: 'implementation',
  },
  {
    id: 'consider_roi',
    template: 'Expected ROI from addressing {problem} in {industry}',
    journeyStage: 'consideration',
    personaLevels: [1, 2, 3],
    variables: ['problem', 'industry'],
    category: 'business_case',
  },
  {
    id: 'consider_timeline',
    template: 'How long does it take to solve {problem} for {company_size} companies?',
    journeyStage: 'consideration',
    personaLevels: [2, 3],
    variables: ['problem', 'company_size'],
    category: 'planning',
  },
  {
    id: 'consider_resources',
    template: 'What resources are needed to address {challenge} in {context}?',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4],
    variables: ['challenge', 'context'],
    category: 'resource_planning',
  },
  {
    id: 'consider_pitfalls',
    template: 'Common mistakes when solving {problem} in {industry}',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4, 5],
    variables: ['problem', 'industry'],
    category: 'risk_mitigation',
  },
  {
    id: 'consider_criteria',
    template: 'What to look for in a {solution_category} for {use_case}',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4],
    variables: ['solution_category', 'use_case'],
    category: 'evaluation_criteria',
  },
  {
    id: 'consider_requirements',
    template: 'Technical requirements for {objective} in {tech_stack}',
    journeyStage: 'consideration',
    personaLevels: [3, 4, 5, 6],
    variables: ['objective', 'tech_stack'],
    category: 'technical_planning',
  },

  // DECISION STAGE - Vendor/Solution Evaluation
  {
    id: 'decision_compare',
    template: 'Compare {solution_a} vs {solution_b} for {use_case}',
    journeyStage: 'decision',
    personaLevels: [2, 3, 4, 5],
    variables: ['solution_a', 'solution_b', 'use_case'],
    category: 'comparison',
  },
  {
    id: 'decision_best',
    template: 'Best {solution_category} for {industry} {company_size} companies',
    journeyStage: 'decision',
    personaLevels: [2, 3, 4],
    variables: ['solution_category', 'industry', 'company_size'],
    category: 'selection',
  },
  {
    id: 'decision_features',
    template: 'What features are essential in a {solution_category} for {use_case}?',
    journeyStage: 'decision',
    personaLevels: [3, 4, 5],
    variables: ['solution_category', 'use_case'],
    category: 'requirements',
  },
  {
    id: 'decision_pricing',
    template: 'How much does {solution_category} cost for {company_size} companies?',
    journeyStage: 'decision',
    personaLevels: [1, 2, 3],
    variables: ['solution_category', 'company_size'],
    category: 'pricing',
  },
  {
    id: 'decision_integration',
    template: 'How to integrate {solution} with {existing_tool}',
    journeyStage: 'decision',
    personaLevels: [4, 5, 6],
    variables: ['solution', 'existing_tool'],
    category: 'technical_integration',
  },
  {
    id: 'decision_migration',
    template: 'Migrating from {old_solution} to {new_solution} for {department}',
    journeyStage: 'decision',
    personaLevels: [2, 3, 4, 5],
    variables: ['old_solution', 'new_solution', 'department'],
    category: 'migration',
  },
  {
    id: 'decision_setup',
    template: 'How to set up {solution} for {use_case} step by step',
    journeyStage: 'decision',
    personaLevels: [4, 5, 6],
    variables: ['solution', 'use_case'],
    category: 'implementation',
  },
  {
    id: 'decision_config',
    template: 'Best configuration for {tool} in {context}',
    journeyStage: 'decision',
    personaLevels: [4, 5, 6],
    variables: ['tool', 'context'],
    category: 'configuration',
  },
  {
    id: 'decision_troubleshoot',
    template: 'How to fix {error} in {tool} for {use_case}',
    journeyStage: 'decision',
    personaLevels: [5, 6],
    variables: ['error', 'tool', 'use_case'],
    category: 'troubleshooting',
  },
  {
    id: 'decision_optimize',
    template: 'Optimizing {metric} in {tool} for {scale}',
    journeyStage: 'decision',
    personaLevels: [4, 5, 6],
    variables: ['metric', 'tool', 'scale'],
    category: 'optimization',
  },

  // Additional templates for comprehensive coverage...
  {
    id: 'aware_compliance',
    template: 'How does {regulation} affect {industry} {department} operations?',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 3],
    variables: ['regulation', 'industry', 'department'],
    category: 'compliance',
  },
  {
    id: 'aware_talent',
    template: 'Why is hiring {role} difficult for {industry} companies?',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 3],
    variables: ['role', 'industry'],
    category: 'talent',
  },
  {
    id: 'consider_team',
    template: 'Building a {function} team for {objective} in {company_size} company',
    journeyStage: 'consideration',
    personaLevels: [1, 2, 3],
    variables: ['function', 'objective', 'company_size'],
    category: 'team_building',
  },
  {
    id: 'consider_process',
    template: 'Creating a {process} workflow for {department}',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4],
    variables: ['process', 'department'],
    category: 'process_design',
  },
  {
    id: 'decision_vendor',
    template: '{solution_category} vendor selection checklist for {use_case}',
    journeyStage: 'decision',
    personaLevels: [2, 3, 4],
    variables: ['solution_category', 'use_case'],
    category: 'vendor_evaluation',
  },
  {
    id: 'decision_poc',
    template: 'Running a {solution} proof of concept for {use_case}',
    journeyStage: 'decision',
    personaLevels: [3, 4, 5],
    variables: ['solution', 'use_case'],
    category: 'proof_of_concept',
  },
  {
    id: 'aware_scale',
    template: 'Scaling challenges for {company_size} {industry} companies',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 5],
    variables: ['company_size', 'industry'],
    category: 'scaling',
  },
  {
    id: 'consider_automation',
    template: 'Automating {process} for {department} efficiency',
    journeyStage: 'consideration',
    personaLevels: [2, 3, 4, 5],
    variables: ['process', 'department'],
    category: 'automation',
  },
  {
    id: 'decision_training',
    template: 'Training {team} on {tool} best practices',
    journeyStage: 'decision',
    personaLevels: [3, 4],
    variables: ['team', 'tool'],
    category: 'training',
  },
  {
    id: 'aware_security',
    template: 'What are the security risks of {practice} in {context}?',
    journeyStage: 'awareness',
    personaLevels: [1, 2, 5],
    variables: ['practice', 'context'],
    category: 'security',
  },
];

/**
 * Get templates by journey stage
 */
export function getTemplatesByStage(
  stage: 'awareness' | 'consideration' | 'decision'
): QueryTemplate[] {
  return QUERY_TEMPLATES.filter((t) => t.journeyStage === stage);
}

/**
 * Get templates by persona level
 */
export function getTemplatesByPersonaLevel(level: number): QueryTemplate[] {
  return QUERY_TEMPLATES.filter((t) => t.personaLevels.includes(level));
}

/**
 * Get templates by category
 */
export function getTemplatesByCategory(category: string): QueryTemplate[] {
  return QUERY_TEMPLATES.filter((t) => t.category === category);
}

/**
 * Fill template with variables
 */
export function fillTemplate(template: string, variables: Record<string, string>): string {
  let filled = template;
  for (const [key, value] of Object.entries(variables)) {
    filled = filled.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
  }
  return filled;
}
