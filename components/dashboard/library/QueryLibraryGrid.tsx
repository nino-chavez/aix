'use client';

/**
 * Query Library Grid
 * Displays saved query sets in a grid layout
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QuerySetExportButton } from './QuerySetExportButton';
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
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {querySets.map((querySet) => (
        <Card
          key={querySet.id}
          className="hover:shadow-lg transition-shadow relative overflow-hidden"
          style={{
            borderLeft: querySet.brand?.primary_color
              ? `4px solid ${querySet.brand.primary_color}`
              : undefined
          }}
        >
          <CardHeader>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <CardTitle className="text-lg">{querySet.name}</CardTitle>
                {querySet.description && (
                  <CardDescription>{querySet.description}</CardDescription>
                )}
              </div>
              {querySet.brand?.logo_url && (
                <img
                  src={querySet.brand.logo_url}
                  alt={querySet.brand.name}
                  className="h-8 w-8 object-contain rounded"
                />
              )}
            </div>
            {querySet.brand && (
              <Badge
                variant="secondary"
                className="mt-2 w-fit"
                style={{
                  backgroundColor: querySet.brand.primary_color
                    ? `${querySet.brand.primary_color}20`
                    : undefined,
                  borderColor: querySet.brand.primary_color || undefined,
                }}
              >
                {querySet.brand.name}
              </Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Stats */}
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-1 text-muted-foreground">
                <FileText className="h-4 w-4" />
                <span>{querySet.totalQueries} queries</span>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>{new Date(querySet.createdAt).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{querySet.industry}</Badge>
              {querySet.tags?.slice(0, 2).map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  <Tag className="h-3 w-3 mr-1" />
                  {tag}
                </Badge>
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Link href={`/dashboard/library/${querySet.id}`} className="flex-1">
                <Button variant="outline" size="sm" className="w-full">
                  View Details
                </Button>
              </Link>
              <QuerySetExportButton
                querySetId={querySet.id}
                querySetName={querySet.name}
                variant="outline"
                size="sm"
              />
              <Link href={`/dashboard/execute?setId=${querySet.id}`}>
                <Button size="sm">Execute</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
