/**
 * ViewSwitcher Component
 *
 * Dropdown component for quickly switching between saved views
 * Shows pinned views, default view, and recent views
 *
 * Part of Phase 22 Sprint 2: Saved Views & Filters
 */

'use client';

import { useState, useEffect } from 'react';
import {
  Star,
  Check,
  Plus,
  Pin,
  Users,
  Lock,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  getUserSavedViews,
  applySavedView,
  trackViewAccess,
  type ViewType,
} from '@/app/actions/saved-views';
import type { SavedView, ViewConfig } from '@/lib/services/saved-views-service';

interface ViewSwitcherProps {
  organizationId: string;
  viewType: ViewType;
  currentViewId?: string;
  onViewChange: (viewId: string, config: ViewConfig) => void;
  onCreateNew: () => void;
}

export function ViewSwitcher({
  organizationId,
  viewType,
  currentViewId,
  onViewChange,
  onCreateNew,
}: ViewSwitcherProps) {
  const [views, setViews] = useState<SavedView[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadViews();
  }, [organizationId, viewType]);

  async function loadViews() {
    setLoading(true);
    try {
      const result = await getUserSavedViews({
        organizationId,
        viewType,
        includeShared: true,
      });

      if (result.success) {
        setViews(result.data);
      }
    } catch (error) {
      console.error('Failed to load views:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleViewSelect(viewId: string) {
    try {
      // Apply the view
      const result = await applySavedView(viewId);

      if (result.success) {
        onViewChange(viewId, result.data);
      }
    } catch (error) {
      console.error('Failed to apply view:', error);
    }
  }

  // Separate views by status
  const pinnedViews = views.filter((v) => v.is_pinned);
  const defaultView = views.find((v) => v.is_default);
  const otherViews = views.filter((v) => !v.is_pinned && !v.is_default);

  function getVisibilityIcon(visibility: string) {
    switch (visibility) {
      case 'org':
        return <Globe className="h-3 w-3 text-muted-foreground" />;
      case 'team':
        return <Users className="h-3 w-3 text-muted-foreground" />;
      default:
        return <Lock className="h-3 w-3 text-muted-foreground" />;
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={loading}>
          <Star className="h-4 w-4 mr-2" />
          {currentViewId
            ? views.find((v) => v.id === currentViewId)?.view_name ||
              'Select View'
            : 'Default View'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Saved Views</DropdownMenuLabel>

        {/* Pinned views */}
        {pinnedViews.length > 0 && (
          <>
            <DropdownMenuSeparator />
            {pinnedViews.map((view) => (
              <DropdownMenuItem
                key={view.id}
                onClick={() => handleViewSelect(view.id)}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Pin className="h-3 w-3" />
                  <span>{view.view_name}</span>
                  {view.id === currentViewId && (
                    <Check className="h-3 w-3 text-brand-500" />
                  )}
                </div>
                {getVisibilityIcon(view.visibility)}
              </DropdownMenuItem>
            ))}
          </>
        )}

        {/* Default view */}
        {defaultView && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => handleViewSelect(defaultView.id)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <Star className="h-3 w-3 fill-brand-500 text-brand-500" />
                <span>{defaultView.view_name}</span>
                {defaultView.id === currentViewId && (
                  <Check className="h-3 w-3 text-brand-500" />
                )}
              </div>
              {getVisibilityIcon(defaultView.visibility)}
            </DropdownMenuItem>
          </>
        )}

        {/* Other views */}
        {otherViews.length > 0 && (
          <>
            <DropdownMenuSeparator />
            {otherViews.map((view) => (
              <DropdownMenuItem
                key={view.id}
                onClick={() => handleViewSelect(view.id)}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <span>{view.view_name}</span>
                  {view.id === currentViewId && (
                    <Check className="h-3 w-3 text-brand-500" />
                  )}
                </div>
                {getVisibilityIcon(view.visibility)}
              </DropdownMenuItem>
            ))}
          </>
        )}

        {views.length === 0 && !loading && (
          <div className="px-2 py-6 text-center text-sm text-muted-foreground">
            No saved views yet
          </div>
        )}

        {/* Create new */}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onCreateNew}>
          <Plus className="h-4 w-4 mr-2" />
          Create New View
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
