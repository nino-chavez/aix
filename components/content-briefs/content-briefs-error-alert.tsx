/**
 * Content Briefs Error Alert
 * Phase 5, Week 15-16: UI Components
 *
 * Displays error messages with retry functionality.
 */

import { AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ContentBriefsErrorAlertProps {
  error: string;
  onRetry: () => void;
}

export function ContentBriefsErrorAlert({ error, onRetry }: ContentBriefsErrorAlertProps) {
  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Generation Failed</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{error}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-2"
        >
          Retry
        </Button>
      </AlertDescription>
    </Alert>
  );
}
