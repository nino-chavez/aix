/**
 * 24 Persona definitions across organizational hierarchy
 * 6 levels × 4 functional areas
 */

export interface PersonaDefinition {
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  levelName: string;
  function: 'technical' | 'business' | 'operations' | 'product';
  title: string;
  painPoints: string[];
  searchBehavior: string;
  journeyFocus: 'awareness' | 'consideration' | 'decision';
}

export const PERSONAS: PersonaDefinition[] = [
  // LEVEL 1: C-Suite
  {
    id: 'ceo',
    level: 1,
    levelName: 'C-Suite',
    function: 'business',
    title: 'CEO',
    painPoints: [
      'Revenue growth stagnation',
      'Market share erosion',
      'Digital transformation ROI uncertainty',
      'Board pressure for innovation',
      'Competitive disruption threats',
    ],
    searchBehavior: 'Strategic, high-level, ROI-focused',
    journeyFocus: 'awareness',
  },
  {
    id: 'cfo',
    level: 1,
    levelName: 'C-Suite',
    function: 'business',
    title: 'CFO',
    painPoints: [
      'Budget optimization under constraints',
      'Cost reduction without productivity loss',
      'Financial forecasting accuracy',
      'Risk management in uncertain markets',
      'Technology spend justification',
    ],
    searchBehavior: 'Cost-focused, risk-averse, data-driven',
    journeyFocus: 'consideration',
  },
  {
    id: 'cto',
    level: 1,
    levelName: 'C-Suite',
    function: 'technical',
    title: 'CTO',
    painPoints: [
      'Legacy system modernization',
      'Tech debt accumulation',
      'Talent retention and recruitment',
      'Scaling infrastructure costs',
      'Security and compliance risks',
    ],
    searchBehavior: 'Architecture-focused, long-term vision',
    journeyFocus: 'awareness',
  },
  {
    id: 'cmo',
    level: 1,
    levelName: 'C-Suite',
    function: 'business',
    title: 'CMO',
    painPoints: [
      'Customer acquisition cost rising',
      'Attribution and measurement challenges',
      'Brand differentiation in crowded market',
      'Marketing technology stack complexity',
      'Proving marketing ROI',
    ],
    searchBehavior: 'Brand and growth-focused, metrics-driven',
    journeyFocus: 'consideration',
  },

  // LEVEL 2: VP/Director
  {
    id: 'vp_engineering',
    level: 2,
    levelName: 'VP/Director',
    function: 'technical',
    title: 'VP Engineering',
    painPoints: [
      'Development velocity bottlenecks',
      'Code quality and technical debt',
      'Team productivity and tooling',
      'Deployment frequency and reliability',
      'Engineering culture and retention',
    ],
    searchBehavior: 'Process and tooling-focused, efficiency-driven',
    journeyFocus: 'consideration',
  },
  {
    id: 'vp_sales',
    level: 2,
    levelName: 'VP/Director',
    function: 'business',
    title: 'VP Sales',
    painPoints: [
      'Sales cycle length and complexity',
      'Pipeline visibility and forecasting',
      'Sales enablement and training',
      'CRM adoption and data quality',
      'Quota attainment across team',
    ],
    searchBehavior: 'Pipeline-focused, revenue-driven',
    journeyFocus: 'decision',
  },
  {
    id: 'vp_operations',
    level: 2,
    levelName: 'VP/Director',
    function: 'operations',
    title: 'VP Operations',
    painPoints: [
      'Process inefficiency and waste',
      'Supply chain disruptions',
      'Resource allocation optimization',
      'Quality control and compliance',
      'Cross-functional coordination',
    ],
    searchBehavior: 'Efficiency-focused, process-oriented',
    journeyFocus: 'consideration',
  },
  {
    id: 'director_product',
    level: 2,
    levelName: 'VP/Director',
    function: 'product',
    title: 'Director of Product',
    painPoints: [
      'Product-market fit validation',
      'Roadmap prioritization conflicts',
      'Feature adoption and engagement',
      'Customer feedback synthesis',
      'Competitive feature parity',
    ],
    searchBehavior: 'User-focused, data-driven, experimental',
    journeyFocus: 'awareness',
  },

  // LEVEL 3: Manager
  {
    id: 'engineering_manager',
    level: 3,
    levelName: 'Manager',
    function: 'technical',
    title: 'Engineering Manager',
    painPoints: [
      'Sprint planning and estimation accuracy',
      'Technical debt prioritization',
      'Team member growth and mentoring',
      'Cross-team dependencies',
      'Bug vs feature balance',
    ],
    searchBehavior: 'Tactical, team-focused, delivery-oriented',
    journeyFocus: 'decision',
  },
  {
    id: 'product_manager',
    level: 3,
    levelName: 'Manager',
    function: 'product',
    title: 'Product Manager',
    painPoints: [
      'Stakeholder alignment and buy-in',
      'User research and validation',
      'Metrics and success criteria definition',
      'Engineering collaboration friction',
      'Feature scope creep',
    ],
    searchBehavior: 'User story-focused, research-driven',
    journeyFocus: 'consideration',
  },
  {
    id: 'marketing_manager',
    level: 3,
    levelName: 'Manager',
    function: 'business',
    title: 'Marketing Manager',
    painPoints: [
      'Campaign performance tracking',
      'Content production bottlenecks',
      'Channel optimization and testing',
      'Lead quality and conversion',
      'Budget allocation across channels',
    ],
    searchBehavior: 'Campaign-focused, conversion-driven',
    journeyFocus: 'decision',
  },
  {
    id: 'operations_manager',
    level: 3,
    levelName: 'Manager',
    function: 'operations',
    title: 'Operations Manager',
    painPoints: [
      'Process documentation and training',
      'Workflow automation opportunities',
      'Team capacity and workload',
      'SLA compliance and monitoring',
      'Vendor management and costs',
    ],
    searchBehavior: 'Process-focused, efficiency-driven',
    journeyFocus: 'consideration',
  },

  // LEVEL 4: Team Lead/Supervisor
  {
    id: 'tech_lead',
    level: 4,
    levelName: 'Team Lead',
    function: 'technical',
    title: 'Tech Lead',
    painPoints: [
      'Code review bottlenecks',
      'Architecture decision documentation',
      'Mentoring junior developers',
      'Technical design trade-offs',
      'On-call and incident response',
    ],
    searchBehavior: 'Architecture-focused, hands-on technical',
    journeyFocus: 'decision',
  },
  {
    id: 'project_manager',
    level: 4,
    levelName: 'Team Lead',
    function: 'product',
    title: 'Project Manager',
    painPoints: [
      'Timeline and milestone tracking',
      'Resource constraints and conflicts',
      'Stakeholder communication',
      'Risk identification and mitigation',
      'Change request management',
    ],
    searchBehavior: 'Timeline-focused, risk-averse',
    journeyFocus: 'consideration',
  },
  {
    id: 'team_supervisor',
    level: 4,
    levelName: 'Team Lead',
    function: 'operations',
    title: 'Team Supervisor',
    painPoints: [
      'Shift scheduling and coverage',
      'Performance monitoring and coaching',
      'Escalation handling',
      'Tool and equipment needs',
      'Compliance and safety',
    ],
    searchBehavior: 'Day-to-day focused, problem-solving',
    journeyFocus: 'decision',
  },
  {
    id: 'scrum_master',
    level: 4,
    levelName: 'Team Lead',
    function: 'product',
    title: 'Scrum Master',
    painPoints: [
      'Ceremony effectiveness and engagement',
      'Team velocity inconsistency',
      'Blocker removal and escalation',
      'Agile adoption resistance',
      'Retrospective action follow-through',
    ],
    searchBehavior: 'Process-focused, team dynamics-oriented',
    journeyFocus: 'consideration',
  },

  // LEVEL 5: Senior IC
  {
    id: 'senior_engineer',
    level: 5,
    levelName: 'Senior IC',
    function: 'technical',
    title: 'Senior Engineer',
    painPoints: [
      'Complex problem solving with limited context',
      'Legacy code maintenance',
      'Performance optimization',
      'Testing strategy and coverage',
      'Documentation gaps',
    ],
    searchBehavior: 'Solution-focused, technical depth',
    journeyFocus: 'decision',
  },
  {
    id: 'senior_analyst',
    level: 5,
    levelName: 'Senior IC',
    function: 'business',
    title: 'Senior Analyst',
    painPoints: [
      'Data quality and consistency',
      'Analysis turnaround time pressure',
      'Tool limitations and workarounds',
      'Stakeholder requirement ambiguity',
      'Insight communication and adoption',
    ],
    searchBehavior: 'Data-focused, methodology-driven',
    journeyFocus: 'decision',
  },
  {
    id: 'senior_designer',
    level: 5,
    levelName: 'Senior IC',
    function: 'product',
    title: 'Senior Designer',
    painPoints: [
      'Design system consistency',
      'User research access and budget',
      'Developer handoff clarity',
      'Stakeholder design feedback cycles',
      'Accessibility compliance',
    ],
    searchBehavior: 'User-focused, visual and interaction-driven',
    journeyFocus: 'consideration',
  },
  {
    id: 'solution_architect',
    level: 5,
    levelName: 'Senior IC',
    function: 'technical',
    title: 'Solution Architect',
    painPoints: [
      'Requirement gathering and elicitation',
      'Technology stack evaluation',
      'Scalability and reliability planning',
      'Cross-system integration complexity',
      'Cost vs performance trade-offs',
    ],
    searchBehavior: 'Architecture-focused, trade-off oriented',
    journeyFocus: 'awareness',
  },

  // LEVEL 6: Operator
  {
    id: 'developer',
    level: 6,
    levelName: 'Operator',
    function: 'technical',
    title: 'Developer',
    painPoints: [
      'Bug fixing under time pressure',
      'Unclear requirements and specs',
      'Tool and environment setup',
      'Code review feedback cycles',
      'Learning new technologies',
    ],
    searchBehavior: 'Tactical, how-to focused, code examples',
    journeyFocus: 'decision',
  },
  {
    id: 'data_analyst',
    level: 6,
    levelName: 'Operator',
    function: 'business',
    title: 'Data Analyst',
    painPoints: [
      'SQL query optimization',
      'Dashboard creation and maintenance',
      'Data extraction and transformation',
      'Reporting automation',
      'Ad-hoc analysis requests',
    ],
    searchBehavior: 'Query-focused, tool-specific searches',
    journeyFocus: 'decision',
  },
  {
    id: 'coordinator',
    level: 6,
    levelName: 'Operator',
    function: 'operations',
    title: 'Coordinator',
    painPoints: [
      'Task prioritization and juggling',
      'Communication and follow-up',
      'Process adherence and compliance',
      'Data entry and accuracy',
      'Software tool proficiency',
    ],
    searchBehavior: 'Task-focused, step-by-step instructions',
    journeyFocus: 'decision',
  },
  {
    id: 'support_engineer',
    level: 6,
    levelName: 'Operator',
    function: 'technical',
    title: 'Support Engineer',
    painPoints: [
      'Ticket volume and response time',
      'Knowledge base gaps',
      'Escalation criteria and process',
      'Tool limitations',
      'Customer frustration management',
    ],
    searchBehavior: 'Troubleshooting-focused, error message searches',
    journeyFocus: 'decision',
  },
];

/**
 * Get persona by ID
 */
export function getPersona(id: string): PersonaDefinition | undefined {
  return PERSONAS.find((p) => p.id === id);
}

/**
 * Get personas by level
 */
export function getPersonasByLevel(level: number): PersonaDefinition[] {
  return PERSONAS.filter((p) => p.level === level);
}

/**
 * Get personas by function
 */
export function getPersonasByFunction(
  func: 'technical' | 'business' | 'operations' | 'product'
): PersonaDefinition[] {
  return PERSONAS.filter((p) => p.function === func);
}

/**
 * Get all persona IDs
 */
export function getAllPersonaIds(): string[] {
  return PERSONAS.map((p) => p.id);
}
