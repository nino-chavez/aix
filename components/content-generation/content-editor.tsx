/**
 * Content Editor
 * Phase 5, Week 15-16: UI Components
 *
 * Rich text editor with auto-save functionality for generated content.
 */

'use client';

import { useState } from 'react';
import { Loader2, Check, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useDebouncedCallback } from '@/lib/hooks/use-debounced-callback';

interface ContentEditorProps {
  contentId: string;
  initialContent: string;
  briefTitle: string;
  wordCountTarget?: { min: number; max: number };
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function ContentEditor({
  contentId,
  initialContent,
  briefTitle,
  wordCountTarget,
}: ContentEditorProps) {
  const [content, setContent] = useState(initialContent);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  // Calculate word count
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const characterCount = content.length;

  // Auto-save function
  const saveContent = async (updatedContent: string) => {
    try {
      setSaveStatus('saving');
      setSaveError(null);

      const response = await fetch(`/api/content/${contentId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: updatedContent }),
      });

      if (!response.ok) {
        throw new Error('Failed to save content');
      }

      setSaveStatus('saved');

      // Reset to idle after 2 seconds
      setTimeout(() => {
        setSaveStatus('idle');
      }, 2000);
    } catch (err) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Failed to save');
    }
  };

  // Debounced save callback (2 second delay)
  const debouncedSave = useDebouncedCallback(saveContent, 2000);

  // Handle content changes
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const updatedContent = e.target.value;
    setContent(updatedContent);
    debouncedSave(updatedContent);
  };

  // Word count status
  const getWordCountStatus = () => {
    if (!wordCountTarget) return null;

    if (wordCount < wordCountTarget.min) {
      return {
        color: 'text-semantic-error',
        label: 'Below target',
      };
    }
    if (wordCount > wordCountTarget.max) {
      return {
        color: 'text-semantic-warning',
        label: 'Above target',
      };
    }
    return {
      color: 'text-semantic-success',
      label: 'On target',
    };
  };

  const wordCountStatus = getWordCountStatus();

  return (
    <Card className="rounded-xl">
      <CardHeader>
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-4">
            <CardTitle className="text-heading-lg">
              {briefTitle}
            </CardTitle>

            {/* Save Status Indicator */}
            <div className="flex items-center gap-2">
              {saveStatus === 'saving' && (
                <Badge variant="outline" className="gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </Badge>
              )}
              {saveStatus === 'saved' && (
                <Badge
                  variant="outline"
                  className="gap-1.5 bg-semantic-success/10 text-semantic-success border-semantic-success/20"
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>Saved</span>
                </Badge>
              )}
              {saveStatus === 'error' && (
                <Badge
                  variant="outline"
                  className="gap-1.5 bg-semantic-error/10 text-semantic-error border-semantic-error/20"
                >
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  <span>Error</span>
                </Badge>
              )}
            </div>
          </div>

          {/* Word Count Stats */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-body-sm text-muted-foreground">
                Words:
              </span>
              <span
                className={cn(
                  'text-body-sm font-medium',
                  wordCountStatus?.color || 'text-foreground'
                )}
              >
                {wordCount}
              </span>
              {wordCountTarget && (
                <>
                  <span className="text-body-sm text-muted-foreground">
                    / {wordCountTarget.min}-{wordCountTarget.max}
                  </span>
                  {wordCountStatus && (
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-body-sm',
                        wordCountStatus.color === 'text-semantic-success' && 'bg-semantic-success/10 text-semantic-success border-semantic-success/20',
                        wordCountStatus.color === 'text-semantic-warning' && 'bg-semantic-warning/10 text-semantic-warning border-semantic-warning/20',
                        wordCountStatus.color === 'text-semantic-error' && 'bg-semantic-error/10 text-semantic-error border-semantic-error/20'
                      )}
                    >
                      {wordCountStatus.label}
                    </Badge>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-body-sm text-muted-foreground">
                Characters:
              </span>
              <span className="text-body-sm font-medium">
                {characterCount}
              </span>
            </div>
          </div>

          {/* Error Message */}
          {saveError && (
            <p className="text-body-sm text-semantic-error">
              {saveError}
            </p>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <Textarea
          value={content}
          onChange={handleContentChange}
          className="min-h-[600px] text-body-md resize-y"
          placeholder="Start writing your AEO-optimized content..."
          aria-label={`Content editor for ${briefTitle}`}
        />
      </CardContent>
    </Card>
  );
}
