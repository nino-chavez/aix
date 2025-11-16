/**
 * Test Header Component
 * Loads basic test information for header display
 */

import { getPromptTest } from '@/app/actions/prompt-tests';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Play, Pause, CheckCircle } from 'lucide-react';
import { notFound } from 'next/navigation';

function getStatusColor(status: string) {
  switch (status) {
    case 'draft':
      return 'bg-gray-100 text-gray-800';
    case 'running':
      return 'bg-blue-100 text-blue-800';
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'paused':
      return 'bg-yellow-100 text-yellow-800';
    case 'failed':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

export async function TestHeader({ testId }: { testId: string }) {
  const testResult = await getPromptTest(testId);

  if (!testResult.success || !testResult.data) {
    notFound();
  }

  const test = testResult.data;

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold">{test.name}</h1>
          <Badge className={getStatusColor(test.status)}>{test.status}</Badge>
        </div>
        {test.description && (
          <p className="text-muted-foreground mb-2">{test.description}</p>
        )}
        {test.hypothesis && (
          <div className="bg-muted/50 p-3 rounded-lg">
            <span className="font-semibold">Hypothesis: </span>
            {test.hypothesis}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        {test.status === 'draft' && (
          <Button size="sm">
            <Play className="mr-2 h-4 w-4" />
            Start Test
          </Button>
        )}
        {test.status === 'running' && (
          <>
            <Button variant="outline" size="sm">
              <Pause className="mr-2 h-4 w-4" />
              Pause
            </Button>
            <Button size="sm">
              <CheckCircle className="mr-2 h-4 w-4" />
              Complete
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

