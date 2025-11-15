/**
 * QueryQualityIndicator Component
 * Phase 4: Display query quality assessment results
 *
 * Shows quality scores, component breakdown, issues, and recommendations
 * Used in Rich and Premium modes to provide quality feedback
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  AlertCircle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  MessageSquare,
  Target,
  Lightbulb,
  Info,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface QueryQualityAssessment {
  overallScore: number;
  complexity: number;
  conversationality: number;
  intent: number;
  answerability: number;
  issues: string[];
  recommendations: string[];
}

interface QueryQualityIndicatorProps {
  assessment: QueryQualityAssessment;
  threshold?: number;
  showDetails?: boolean;
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-500';
  if (score >= 70) return 'text-yellow-500';
  if (score >= 50) return 'text-orange-500';
  return 'text-red-500';
}

function getScoreGrade(score: number): string {
  if (score >= 90) return 'Excellent';
  if (score >= 80) return 'Good';
  if (score >= 70) return 'Fair';
  if (score >= 50) return 'Poor';
  return 'Very Poor';
}

function getProgressColor(score: number): string {
  if (score >= 80) return 'bg-green-500';
  if (score >= 70) return 'bg-yellow-500';
  if (score >= 50) return 'bg-orange-500';
  return 'bg-red-500';
}

export function QueryQualityIndicator({
  assessment,
  threshold = 70,
  showDetails = true,
}: QueryQualityIndicatorProps) {
  const passed = assessment.overallScore >= threshold;
  const scoreColor = getScoreColor(assessment.overallScore);
  const grade = getScoreGrade(assessment.overallScore);

  return (
    <Card className="bg-white/[0.03] border-white/10">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              Query Quality Assessment
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-white/60" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Quality is assessed across 4 dimensions: Complexity (30%), Conversationality (30%),
                      Intent Clarity (20%), and Answerability (20%).
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
            <CardDescription className="text-white/60">
              {passed
                ? `Quality score meets threshold (${threshold}+)`
                : `Quality score below threshold (${threshold} required)`}
            </CardDescription>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-bold ${scoreColor}`}>
              {assessment.overallScore}
            </div>
            <div className="text-xs text-white/60">out of 100</div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Overall Status */}
        <div className={`flex items-center gap-3 p-4 rounded-lg ${
          passed ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'
        }`}>
          {passed ? (
            <CheckCircle2 className="h-6 w-6 text-green-500" />
          ) : (
            <XCircle className="h-6 w-6 text-red-500" />
          )}
          <div className="flex-1">
            <div className="font-semibold text-white">
              {passed ? 'Query Approved' : 'Query Needs Improvement'}
            </div>
            <div className="text-sm text-white/70">
              Grade: {grade} • {passed ? 'Ready for execution' : 'Refinement required'}
            </div>
          </div>
          <Badge variant={passed ? 'default' : 'destructive'} className="text-xs">
            {passed ? 'PASS' : 'FAIL'}
          </Badge>
        </div>

        {/* Component Breakdown */}
        {showDetails && (
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Score Breakdown
            </h4>

            {/* Complexity (30%) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-white/70">Complexity</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-3 w-3 text-white/40" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs max-w-xs">
                          Measures query sophistication, natural language quality, and specificity.
                          Weight: 30%
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <span className={`font-medium ${getScoreColor(assessment.complexity)}`}>
                  {assessment.complexity}/100
                </span>
              </div>
              <div className="relative">
                <Progress value={assessment.complexity} className="h-2" />
                <div
                  className={`absolute top-0 left-0 h-2 rounded-full ${getProgressColor(assessment.complexity)}`}
                  style={{ width: `${assessment.complexity}%` }}
                />
              </div>
            </div>

            {/* Conversationality (30%) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-white/70">Conversationality</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-3 w-3 text-white/40" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs max-w-xs">
                          Evaluates natural language structure, question format, and conversational tone.
                          Weight: 30%
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <span className={`font-medium ${getScoreColor(assessment.conversationality)}`}>
                  {assessment.conversationality}/100
                </span>
              </div>
              <div className="relative">
                <Progress value={assessment.conversationality} className="h-2" />
                <div
                  className={`absolute top-0 left-0 h-2 rounded-full ${getProgressColor(assessment.conversationality)}`}
                  style={{ width: `${assessment.conversationality}%` }}
                />
              </div>
            </div>

            {/* Intent (20%) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-white/70">Intent Clarity</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-3 w-3 text-white/40" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs max-w-xs">
                          Classifies query intent (problem/solution, comparative, etc.) and clarity.
                          Weight: 20%
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <span className={`font-medium ${getScoreColor(assessment.intent)}`}>
                  {assessment.intent}/100
                </span>
              </div>
              <div className="relative">
                <Progress value={assessment.intent} className="h-2" />
                <div
                  className={`absolute top-0 left-0 h-2 rounded-full ${getProgressColor(assessment.intent)}`}
                  style={{ width: `${assessment.intent}%` }}
                />
              </div>
            </div>

            {/* Answerability (20%) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-white/70">Answerability</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-3 w-3 text-white/40" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs max-w-xs">
                          Predicts likelihood of receiving quality citations from LLMs.
                          Weight: 20%
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <span className={`font-medium ${getScoreColor(assessment.answerability)}`}>
                  {assessment.answerability}/100
                </span>
              </div>
              <div className="relative">
                <Progress value={assessment.answerability} className="h-2" />
                <div
                  className={`absolute top-0 left-0 h-2 rounded-full ${getProgressColor(assessment.answerability)}`}
                  style={{ width: `${assessment.answerability}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Issues */}
        {assessment.issues.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-orange-500" />
              Issues Found ({assessment.issues.length})
            </h4>
            <div className="space-y-2">
              {assessment.issues.map((issue, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 p-3 rounded-lg bg-orange-500/10 border border-orange-500/20"
                >
                  <XCircle className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-white/80">{issue}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {assessment.recommendations.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-blue-500" />
              Recommendations ({assessment.recommendations.length})
            </h4>
            <div className="space-y-2">
              {assessment.recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20"
                >
                  <Target className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-white/80">{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No Issues/Recommendations */}
        {assessment.issues.length === 0 && assessment.recommendations.length === 0 && passed && (
          <div className="flex items-center gap-2 p-4 rounded-lg bg-green-500/10 border border-green-500/20">
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            <span className="text-sm text-white/80">
              No issues detected. Your query is well-structured and ready for execution.
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
