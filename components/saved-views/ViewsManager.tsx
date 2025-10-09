/**
 * ViewsManager Component
 *
 * Full management interface for saved views including:
 * - List all user views
 * - Edit, delete, clone views
 * - Manage sharing
 * - Set default/pinned status
 *
 * Part of Phase 22 Sprint 2: Saved Views & Filters
 */

'use client';

import { useState, useEffect } from 'react';
import {
  Star,
  Pin,
  MoreVertical,
  Trash2,
  Edit,
  Copy,
  Share2,
  Users,
  Lock,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  getUserSavedViews,
  deleteSavedView,
  setDefaultView,
  toggleViewPinned,
  cloneView,
  type ViewType,
} from '@/app/actions/saved-views';
import type { SavedView } from '@/lib/services/saved-views-service';
import { SaveViewDialog } from './SaveViewDialog';

interface ViewsManagerProps {
  organizationId: string;
  viewType?: ViewType;
}

export function ViewsManager({ organizationId, viewType }: ViewsManagerProps) {
  const [views, setViews] = useState<SavedView[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [viewToDelete, setViewToDelete] = useState<SavedView | null>(null);
  const [editingView, setEditingView] = useState<SavedView | null>(null);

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

  async function handleDelete() {
    if (!viewToDelete) return;

    try {
      const result = await deleteSavedView(viewToDelete.id);

      if (result.success) {
        setViews(views.filter((v) => v.id !== viewToDelete.id));
        setDeleteDialogOpen(false);
        setViewToDelete(null);
      }
    } catch (error) {
      console.error('Failed to delete view:', error);
    }
  }

  async function handleSetDefault(view: SavedView) {
    try {
      const result = await setDefaultView(view.id);

      if (result.success) {
        // Update local state
        setViews(
          views.map((v) => ({
            ...v,
            is_default:
              v.id === view.id ? true : v.view_type === view.view_type ? false : v.is_default,
          }))
        );
      }
    } catch (error) {
      console.error('Failed to set default:', error);
    }
  }

  async function handleTogglePin(view: SavedView) {
    try {
      const result = await toggleViewPinned(view.id, !view.is_pinned);

      if (result.success) {
        setViews(
          views.map((v) =>
            v.id === view.id ? { ...v, is_pinned: !v.is_pinned } : v
          )
        );
      }
    } catch (error) {
      console.error('Failed to toggle pin:', error);
    }
  }

  async function handleClone(view: SavedView) {
    try {
      const result = await cloneView({
        sourceViewId: view.id,
        newName: `${view.view_name} (Copy)`,
      });

      if (result.success) {
        await loadViews();
      }
    } catch (error) {
      console.error('Failed to clone view:', error);
    }
  }

  function getVisibilityIcon(visibility: string) {
    switch (visibility) {
      case 'org':
        return <Globe className="h-4 w-4 text-muted-foreground" />;
      case 'team':
        return <Users className="h-4 w-4 text-muted-foreground" />;
      default:
        return <Lock className="h-4 w-4 text-muted-foreground" />;
    }
  }

  function getVisibilityLabel(visibility: string) {
    switch (visibility) {
      case 'org':
        return 'Organization';
      case 'team':
        return 'Team';
      default:
        return 'Private';
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <div className="h-6 bg-muted animate-pulse rounded w-1/3" />
              <div className="h-4 bg-muted animate-pulse rounded w-2/3 mt-2" />
            </CardHeader>
          </Card>
        ))}
      </div>
    );
  }

  if (views.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-muted-foreground">
            No saved views yet. Create your first view to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {views.map((view) => (
          <Card key={view.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-lg">{view.view_name}</CardTitle>
                    {view.is_default && (
                      <Star className="h-4 w-4 fill-brand-500 text-brand-500" />
                    )}
                    {view.is_pinned && <Pin className="h-4 w-4 text-brand-500" />}
                  </div>
                  {view.description && (
                    <CardDescription>{view.description}</CardDescription>
                  )}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      {getVisibilityIcon(view.visibility)}
                      <span>{getVisibilityLabel(view.visibility)}</span>
                    </div>
                    <span>•</span>
                    <span>{view.access_count} accesses</span>
                    {view.last_accessed_at && (
                      <>
                        <span>•</span>
                        <span>
                          Last used{' '}
                          {new Date(view.last_accessed_at).toLocaleDateString()}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setEditingView(view)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleClone(view)}>
                      <Copy className="h-4 w-4 mr-2" />
                      Clone
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleSetDefault(view)}>
                      <Star className="h-4 w-4 mr-2" />
                      Set as Default
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleTogglePin(view)}>
                      <Pin className="h-4 w-4 mr-2" />
                      {view.is_pinned ? 'Unpin' : 'Pin'}
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Share2 className="h-4 w-4 mr-2" />
                      Share
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => {
                        setViewToDelete(view);
                        setDeleteDialogOpen(true);
                      }}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Saved View?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{viewToDelete?.view_name}&quot;?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Dialog */}
      {editingView && (
        <SaveViewDialog
          organizationId={organizationId}
          viewType={editingView.view_type}
          currentConfig={editingView.config}
          existingViewId={editingView.id}
          existingViewName={editingView.view_name}
          onSaved={() => {
            setEditingView(null);
            loadViews();
          }}
          trigger={<div />}
        />
      )}
    </>
  );
}
