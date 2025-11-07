/**
 * Content Opportunities Board Component
 * Kanban-style board for managing content opportunities
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, FileText, CheckCircle, Clock, X } from 'lucide-react';
import type { ContentOpportunity } from '@/lib/services/content-opportunity-service';
import { getAllOpportunities } from '@/app/actions/content-opportunities';
import { OpportunityCard } from './OpportunityCard';

const STATUS_COLUMNS = [
  { id: 'open', label: 'Open', icon: FileText, color: 'text-blue-500' },
  { id: 'in_progress', label: 'In Progress', icon: Clock, color: 'text-yellow-500' },
  { id: 'completed', label: 'Completed', icon: CheckCircle, color: 'text-green-500' },
  { id: 'dismissed', label: 'Dismissed', icon: X, color: 'text-gray-500' },
] as const;

export function ContentOpportunitiesBoard() {
  const [opportunities, setOpportunities] = useState<ContentOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOpportunities = async () => {
    setLoading(true);
    try {
      const result = await getAllOpportunities();
      if (result.success && result.data) {
        setOpportunities(result.data);
      }
    } catch (error) {
      console.error('Failed to load opportunities:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOpportunities();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground">Loading opportunities...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {STATUS_COLUMNS.map((column) => {
        const Icon = column.icon;
        const columnOpportunities = opportunities.filter(
          (opp) => opp.status === column.id
        );

        return (
          <div key={column.id} className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Icon className={`h-5 w-5 ${column.color}`} />
                <h3 className="font-semibold">{column.label}</h3>
                <Badge variant="secondary">{columnOpportunities.length}</Badge>
              </div>
            </div>

            <div className="space-y-3 min-h-[200px]">
              {columnOpportunities.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  No {column.label.toLowerCase()} opportunities
                </div>
              ) : (
                columnOpportunities.map((opp) => (
                  <OpportunityCard
                    key={opp.id}
                    opportunity={opp}
                    onUpdate={loadOpportunities}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

