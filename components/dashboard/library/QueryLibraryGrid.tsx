'use client';

/**
 * Query Library Grid
 * Displays saved query sets in a grid layout
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QuerySetExportButton } from './QuerySetExportButton';
import { SelectableCard } from '@/components/dashboard/SelectableCard';
import type { QuerySet } from '@/app/actions/query-library';
import { Calendar, Tag, FileText } from 'lucide-react';
import Link from 'next/link';

interface QueryLibraryGridProps {
  querySets: QuerySet[];
}

export function QueryLibraryGrid({ querySets }: QueryLibraryGridProps) {
  if (querySets.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {querySets.map((querySet) => (
        <SelectableCard key={querySet.id} id={querySet.id}>
          <Card
            className="group hover:shadow-2xl hover:shadow-brand-500/10 transition-all duration-200 relative overflow-hidden bg-white/[0.02] border-white/10 hover:border-white/20"
            style={{
              borderLeft: querySet.brand?.primary_color
                ? `6px solid ${querySet.brand.primary_color}`
                : undefined
            }}
          >
          <CardHeader className="pb-3">
            {/* Brand Identity Row */}
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                {querySet.brand?.logo_url && (
                  <div
                    className="h-12 w-12 rounded-lg flex items-center justify-center p-2 bg-white/5 border border-white/10"
                    style={{
                      backgroundColor: querySet.brand.primary_color
                        ? `${querySet.brand.primary_color}15`
                        : undefined,
                    }}
                  >
                    <img
                      src={querySet.brand.logo_url}
                      alt={querySet.brand.name}
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                <div className="flex-1">
                  {querySet.brand && (
                    <Badge
                      variant="secondary"
                      className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider"
                      style={{
                        backgroundColor: querySet.brand.primary_color
                          ? `${querySet.brand.primary_color}25`
                          : undefined,
                        borderColor: querySet.brand.primary_color
                          ? `${querySet.brand.primary_color}60`
                          : undefined,
                        color: querySet.brand.primary_color || undefined,
                      }}
                    >
                      {querySet.brand.name}
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-[10px] text-white/60 border-white/20">
                    {querySet.industry}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Title and Description */}
            <div>
              <Link href={`/dashboard/library/${querySet.id}`}>
                <CardTitle className="text-xl font-bold text-white group-hover:text-brand-400 transition-colors cursor-pointer line-clamp-2">
                  {querySet.name}
                </CardTitle>
              </Link>
              {querySet.description && (
                <CardDescription className="mt-2 text-sm text-white/60 line-clamp-2">
                  {querySet.description}
                </CardDescription>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/10">
                <FileText className="h-4 w-4 text-brand-400 flex-shrink-0" />
                <div>
                  <div className="text-lg font-bold text-white">{querySet.totalQueries}</div>
                  <div className="text-[10px] text-white/50 uppercase tracking-wider">Queries</div>
                </div>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/10">
                <Calendar className="h-4 w-4 text-white/50 flex-shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white">
                    {new Date(querySet.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                  <div className="text-[10px] text-white/50 uppercase tracking-wider">Created</div>
                </div>
              </div>
            </div>

            {/* Tags */}
            {querySet.tags && querySet.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {querySet.tags.slice(0, 3).map((tag) => (
                  <Badge key={tag} variant="outline" className="text-[10px] text-white/70 border-white/20 bg-white/[0.02]">
                    <Tag className="h-2.5 w-2.5 mr-1" />
                    {tag}
                  </Badge>
                ))}
                {querySet.tags.length > 3 && (
                  <Badge variant="outline" className="text-[10px] text-white/50 border-white/10">
                    +{querySet.tags.length - 3}
                  </Badge>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-2 border-t border-white/10">
              <Link href={`/dashboard/execute?setId=${querySet.id}`} className="flex-1">
                <Button
                  size="sm"
                  className="w-full bg-brand-500 hover:bg-brand-600 text-white font-semibold"
                >
                  Execute
                </Button>
              </Link>
              <Link href={`/dashboard/library/${querySet.id}`}>
                <Button variant="outline" size="sm" className="border-white/20 text-white/80 hover:text-white hover:bg-white/5">
                  Details
                </Button>
              </Link>
              <QuerySetExportButton
                querySetId={querySet.id}
                querySetName={querySet.name}
                variant="ghost"
                size="sm"
                className="text-white/60 hover:text-white hover:bg-white/5"
              />
            </div>
          </CardContent>
          </Card>
        </SelectableCard>
      ))}
    </div>
  );
}
