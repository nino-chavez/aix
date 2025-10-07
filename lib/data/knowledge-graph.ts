/**
 * Knowledge Graph for semi-structured query generation
 * Structure: Industry → Pain Points → Solutions → Stakeholder Concerns
 */

export interface IndustryNode {
  id: string;
  name: string;
  painPoints: PainPointNode[];
}

export interface PainPointNode {
  id: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  affectedPersonas: string[]; // persona IDs
  solutions: SolutionNode[];
}

export interface SolutionNode {
  id: string;
  approach: string;
  solutionType: 'technology' | 'process' | 'people' | 'strategy';
  stakeholderConcerns: StakeholderConcern[];
}

export interface StakeholderConcern {
  personaLevel: number;
  concern: string;
  queryAngle: string;
}

export const KNOWLEDGE_GRAPH: IndustryNode[] = [
  {
    id: 'saas',
    name: 'SaaS / Software',
    painPoints: [
      {
        id: 'saas_churn',
        description: 'High customer churn rate',
        severity: 'high',
        affectedPersonas: ['ceo', 'cmo', 'product_manager', 'customer_success_manager'],
        solutions: [
          {
            id: 'saas_churn_sol_analytics',
            approach: 'Customer behavior analytics and predictive modeling',
            solutionType: 'technology',
            stakeholderConcerns: [
              {
                personaLevel: 1,
                concern: 'Revenue predictability and growth',
                queryAngle: 'Why do SaaS companies lose customers after first year?',
              },
              {
                personaLevel: 2,
                concern: 'Product engagement metrics',
                queryAngle: 'How to predict customer churn in SaaS products',
              },
              {
                personaLevel: 3,
                concern: 'Feature adoption and retention',
                queryAngle: 'Best practices for improving SaaS customer retention',
              },
            ],
          },
        ],
      },
      {
        id: 'saas_scaling',
        description: 'Infrastructure scaling costs and complexity',
        severity: 'high',
        affectedPersonas: ['cto', 'vp_engineering', 'engineering_manager', 'senior_engineer'],
        solutions: [
          {
            id: 'saas_scaling_sol_cloud',
            approach: 'Cloud-native architecture and auto-scaling',
            solutionType: 'technology',
            stakeholderConcerns: [
              {
                personaLevel: 1,
                concern: 'Infrastructure cost optimization',
                queryAngle: 'What causes cloud costs to spiral for SaaS companies?',
              },
              {
                personaLevel: 2,
                concern: 'System reliability and performance',
                queryAngle: 'Strategies for scaling SaaS infrastructure efficiently',
              },
              {
                personaLevel: 3,
                concern: 'Deployment and monitoring',
                queryAngle: 'How to implement auto-scaling for SaaS applications',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'ecommerce',
    name: 'E-commerce / Retail',
    painPoints: [
      {
        id: 'ecomm_cart_abandonment',
        description: 'Shopping cart abandonment',
        severity: 'high',
        affectedPersonas: ['cmo', 'vp_sales', 'marketing_manager', 'product_manager'],
        solutions: [
          {
            id: 'ecomm_abandon_sol_optimization',
            approach: 'Checkout optimization and cart recovery',
            solutionType: 'technology',
            stakeholderConcerns: [
              {
                personaLevel: 1,
                concern: 'Revenue recovery and conversion',
                queryAngle: 'Why do 70% of shoppers abandon their carts?',
              },
              {
                personaLevel: 2,
                concern: 'Conversion funnel optimization',
                queryAngle: 'How to reduce cart abandonment in e-commerce',
              },
              {
                personaLevel: 3,
                concern: 'Cart recovery campaigns',
                queryAngle: 'Best cart abandonment email strategies for e-commerce',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'fintech',
    name: 'Financial Services / FinTech',
    painPoints: [
      {
        id: 'fintech_compliance',
        description: 'Regulatory compliance complexity',
        severity: 'high',
        affectedPersonas: ['cfo', 'cto', 'vp_operations', 'compliance_officer'],
        solutions: [
          {
            id: 'fintech_compliance_sol_automation',
            approach: 'Automated compliance monitoring and reporting',
            solutionType: 'technology',
            stakeholderConcerns: [
              {
                personaLevel: 1,
                concern: 'Regulatory risk mitigation',
                queryAngle: 'What are the biggest compliance risks for fintech companies?',
              },
              {
                personaLevel: 2,
                concern: 'Compliance process efficiency',
                queryAngle: 'How to automate regulatory compliance for financial services',
              },
              {
                personaLevel: 3,
                concern: 'Compliance reporting and audits',
                queryAngle: 'Best practices for fintech compliance documentation',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'healthcare',
    name: 'Healthcare / MedTech',
    painPoints: [
      {
        id: 'health_data_security',
        description: 'Patient data security and HIPAA compliance',
        severity: 'high',
        affectedPersonas: ['cto', 'ciso', 'vp_engineering', 'compliance_officer'],
        solutions: [
          {
            id: 'health_security_sol_encryption',
            approach: 'End-to-end encryption and access controls',
            solutionType: 'technology',
            stakeholderConcerns: [
              {
                personaLevel: 1,
                concern: 'Data breach liability and reputation',
                queryAngle: 'What are the consequences of healthcare data breaches?',
              },
              {
                personaLevel: 2,
                concern: 'HIPAA compliance implementation',
                queryAngle: 'How to ensure HIPAA compliance for healthcare applications',
              },
              {
                personaLevel: 3,
                concern: 'Security architecture and monitoring',
                queryAngle: 'Best practices for securing patient health information',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing / Industrial',
    painPoints: [
      {
        id: 'mfg_downtime',
        description: 'Unplanned equipment downtime',
        severity: 'high',
        affectedPersonas: ['coo', 'vp_operations', 'operations_manager', 'plant_manager'],
        solutions: [
          {
            id: 'mfg_downtime_sol_predictive',
            approach: 'Predictive maintenance and IoT monitoring',
            solutionType: 'technology',
            stakeholderConcerns: [
              {
                personaLevel: 1,
                concern: 'Production efficiency and costs',
                queryAngle: 'Hidden costs of manufacturing equipment downtime',
              },
              {
                personaLevel: 2,
                concern: 'Maintenance strategy optimization',
                queryAngle: 'How to implement predictive maintenance in manufacturing',
              },
              {
                personaLevel: 3,
                concern: 'Maintenance scheduling and tracking',
                queryAngle: 'Best predictive maintenance tools for manufacturing plants',
              },
            ],
          },
        ],
      },
    ],
  },
];

/**
 * Generate queries from knowledge graph
 */
export function generateQueriesFromGraph(
  industryId: string,
  personaLevel: number,
  count: number = 5
): string[] {
  const industry = KNOWLEDGE_GRAPH.find((i) => i.id === industryId);
  if (!industry) return [];

  const queries: string[] = [];

  for (const painPoint of industry.painPoints) {
    for (const solution of painPoint.solutions) {
      const concerns = solution.stakeholderConcerns.filter(
        (c) => c.personaLevel === personaLevel
      );
      queries.push(...concerns.map((c) => c.queryAngle));

      if (queries.length >= count) {
        return queries.slice(0, count);
      }
    }
  }

  return queries;
}

/**
 * Get all industry IDs
 */
export function getIndustryIds(): string[] {
  return KNOWLEDGE_GRAPH.map((i) => i.id);
}

/**
 * Get pain points for industry
 */
export function getPainPoints(industryId: string): PainPointNode[] {
  const industry = KNOWLEDGE_GRAPH.find((i) => i.id === industryId);
  return industry?.painPoints ?? [];
}
