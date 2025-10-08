'use client';

/**
 * Query Set Table
 * Displays queries in a table format with filtering and actions
 */

import { useState, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { SavedQuery } from '@/app/actions/query-library';
import { Search, Play, TrendingUp } from 'lucide-react';

interface QuerySetTableProps {
  queries: SavedQuery[];
}

export function QuerySetTable({ queries }: QuerySetTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPersona, setFilterPersona] = useState<string>('all');
  const [filterStage, setFilterStage] = useState<string>('all');

  // Get unique personas and stages
  const personas = useMemo(
    () => Array.from(new Set(queries.map((q) => q.persona).filter(Boolean))),
    [queries]
  );

  const stages = useMemo(
    () => Array.from(new Set(queries.map((q) => q.journeyStage).filter(Boolean))),
    [queries]
  );

  // Filter queries
  const filteredQueries = useMemo(() => {
    return queries.filter((query) => {
      const matchesSearch = query.queryText.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesPersona = filterPersona === 'all' || query.persona === filterPersona;
      const matchesStage = filterStage === 'all' || query.journeyStage === filterStage;

      return matchesSearch && matchesPersona && matchesStage;
    });
  }, [queries, searchTerm, filterPersona, filterStage]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search queries..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={filterPersona} onValueChange={setFilterPersona}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Personas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Personas</SelectItem>
            {personas.map((persona) => (
              <SelectItem key={persona} value={persona!}>
                {persona}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterStage} onValueChange={setFilterStage}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Stages" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stages</SelectItem>
            {stages.map((stage) => (
              <SelectItem key={stage} value={stage!}>
                {stage}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Results Count */}
      <div className="text-sm text-muted-foreground">
        Showing {filteredQueries.length} of {queries.length} queries
      </div>

      {/* Table */}
      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50%]">Query</TableHead>
              <TableHead>Persona</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Executed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredQueries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No queries found
                </TableCell>
              </TableRow>
            ) : (
              filteredQueries.map((query) => (
                <TableRow key={query.id}>
                  <TableCell className="font-medium">
                    <div className="max-w-md">
                      <p className="line-clamp-2">{query.queryText}</p>
                      {query.intent && (
                        <p className="text-xs text-muted-foreground mt-1">{query.intent}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {query.persona && (
                      <Badge variant="outline" className="capitalize">
                        {query.persona}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {query.journeyStage && (
                      <Badge
                        variant={
                          query.journeyStage === 'awareness'
                            ? 'secondary'
                            : query.journeyStage === 'consideration'
                              ? 'default'
                              : 'default'
                        }
                        className="capitalize"
                      >
                        {query.journeyStage}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {query.category && (
                      <span className="text-xs text-muted-foreground capitalize">
                        {query.category.replace(/-/g, ' ')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-sm text-muted-foreground">
                        {query.executionCount} times
                      </span>
                      {query.executionCount > 0 && (
                        <TrendingUp className="h-3 w-3 text-green-500" />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Bulk Actions */}
      {filteredQueries.length > 0 && (
        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            Select individual queries or execute all {filteredQueries.length} queries
          </div>
          <Button>
            <Play className="h-4 w-4 mr-2" />
            Execute Filtered Queries
          </Button>
        </div>
      )}
    </div>
  );
}
