'use client';

/**
 * Search Persona Selector Component
 * Allows users to select search persona to influence LLM citation behavior
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Info, Users, Building2, GraduationCap, Newspaper } from 'lucide-react';
import type { SearchPersona } from '@/packages/llm-clients/src/llm-client-base';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface SearchPersonaSelectorProps {
  value: SearchPersona;
  onChange: (persona: SearchPersona) => void;
  disabled?: boolean;
  showDescription?: boolean;
}

const PERSONA_CONFIG: Record<
  SearchPersona,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    description: string;
    expectedSources: string;
    color: string;
  }
> = {
  consumer: {
    label: 'Consumer',
    icon: Users,
    description: 'General consumer researching products/services',
    expectedSources: 'Reviews, forums, social media, marketplaces (Reddit, Amazon, YouTube)',
    color: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
  },
  'enterprise-buyer': {
    label: 'Enterprise Buyer',
    icon: Building2,
    description: 'B2B decision-maker evaluating enterprise solutions',
    expectedSources: 'B2B platforms, analyst reports, case studies (G2, Gartner, Capterra)',
    color: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
  },
  researcher: {
    label: 'Researcher',
    icon: GraduationCap,
    description: 'Academic or professional researcher',
    expectedSources: 'Academic papers, technical docs, research journals (.edu, .gov)',
    color: 'bg-green-500/10 border-green-500/30 text-green-400',
  },
  journalist: {
    label: 'Journalist',
    icon: Newspaper,
    description: 'Media professional gathering sources',
    expectedSources: 'News outlets, press releases, official statements',
    color: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
  },
  default: {
    label: 'Balanced',
    icon: Info,
    description: 'Balanced mix of all source types',
    expectedSources: 'Mix of consumer, commercial, academic, and media sources',
    color: 'bg-gray-500/10 border-gray-500/30 text-gray-400',
  },
};

export function SearchPersonaSelector({
  value,
  onChange,
  disabled = false,
  showDescription = true,
}: SearchPersonaSelectorProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            Search Persona
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-sm">
                  <p className="text-sm">
                    <strong>Search Persona</strong> influences how LLMs search for information
                    and which sources they prioritize in citations. This affects the types of
                    citations returned without filtering any data.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </CardTitle>
        </div>
        <CardDescription className="text-sm text-gray-300">
          Choose how LLMs should search and prioritize citation sources
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {(Object.keys(PERSONA_CONFIG) as SearchPersona[]).map((persona) => {
            const config = PERSONA_CONFIG[persona];
            const Icon = config.icon;
            const isSelected = value === persona;

            return (
              <button
                key={persona}
                type="button"
                onClick={() => !disabled && onChange(persona)}
                disabled={disabled}
                className={`
                  relative p-4 rounded-lg border-2 text-left transition-all
                  ${isSelected 
                    ? `${config.color} border-brand-500 bg-brand-500/10 shadow-lg shadow-brand-500/20` 
                    : 'border-white/10 bg-card opacity-70 hover:opacity-100 hover:border-brand-500/50'
                  }
                  ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                `}
              >
                <div className="flex items-start gap-3">
                  <Icon className={`h-5 w-5 mt-0.5 ${isSelected ? '' : 'text-muted-foreground'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className={`font-medium ${isSelected ? '' : 'text-foreground'}`}>
                        {config.label}
                      </p>
                      {isSelected && (
                        <Badge className="bg-brand-500 text-white border-brand-500 text-xs">
                          SELECTED
                        </Badge>
                      )}
                    </div>
                    {showDescription && (
                      <>
                        <p className="text-sm text-gray-300 mb-2">
                          {config.description}
                        </p>
                        <p className="text-sm italic text-gray-400">
                          Sources: {config.expectedSources}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Help Text */}
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
          <p className="text-xs text-blue-300">
            <strong>💡 Tip:</strong> Search personas guide citation behavior without filtering results.
            All citations are preserved and categorized by source type for full transparency.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
