/**
 * Task List Component
 * Displays and manages tasks for a content opportunity
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Plus, User, UserCircle } from 'lucide-react';
import type { ContentTask } from '@/lib/services/content-opportunity-service';
import {
  getOpportunityTasks,
  createOpportunityTasks,
  assignTask,
  getOrgMembersForAssignment,
} from '@/app/actions/content-opportunities';
import { useToast } from '@/lib/hooks/use-toast';

interface TaskListProps {
  opportunityId: string;
  initialTasks?: ContentTask[];
  refreshTrigger?: number;
}

export function TaskList({ opportunityId, initialTasks = [], refreshTrigger }: TaskListProps) {
  const [tasks, setTasks] = useState<ContentTask[]>(initialTasks);
  const [loading, setLoading] = useState(false);
  const [orgMembers, setOrgMembers] = useState<Array<{ id: string; name: string }>>([]);
  const [assigningTaskId, setAssigningTaskId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadTasks();
    loadOrgMembers();
  }, [opportunityId, refreshTrigger]);

  const loadOrgMembers = async () => {
    try {
      const result = await getOrgMembersForAssignment();
      if (result.success && result.data) {
        setOrgMembers(result.data);
      }
    } catch (_error) {
      console.error('Failed to load org members:', _error);
    }
  };

  const handleAssignTask = async (taskId: string, userId: string | null) => {
    setAssigningTaskId(taskId);
    try {
      const result = await assignTask(taskId, userId);
      if (result.success && result.data) {
        // Update task in local state
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? result.data! : t))
        );
        toast({
          title: userId ? 'Task assigned' : 'Task unassigned',
          description: userId
            ? 'Task has been assigned successfully'
            : 'Task has been unassigned',
        });
      } else {
        toast({
          title: 'Assignment failed',
          description: result.error || 'Failed to assign task',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Assignment failed',
        description: 'An error occurred while assigning the task',
        variant: 'destructive',
      });
    } finally {
      setAssigningTaskId(null);
    }
  };

  const loadTasks = async () => {
    setLoading(true);
    try {
      const result = await getOpportunityTasks(opportunityId);
      if (result.success && result.data) {
        setTasks(result.data);
      }
    } catch (_error) {
      console.error('Failed to load tasks:', _error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTasks = async () => {
    setLoading(true);
    try {
      const result = await createOpportunityTasks(opportunityId);
      if (result.success && result.data) {
        setTasks(result.data);
        toast({
          title: 'Tasks created',
          description: `${result.data.length} tasks have been generated`,
        });
      } else {
        toast({
          title: 'Failed to create tasks',
          description: result.error || 'Failed to create tasks',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Failed to create tasks',
        description: 'An error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading && tasks.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground">Loading tasks...</p>
        </CardContent>
      </Card>
    );
  }

  if (tasks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Tasks</CardTitle>
            <Button onClick={handleCreateTasks} disabled={loading} size="sm">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Generate Tasks
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No tasks yet. Generate tasks to get started on this opportunity.
          </p>
        </CardContent>
      </Card>
    );
  }

  const taskGroups = {
    todo: tasks.filter((t) => t.status === 'todo'),
    in_progress: tasks.filter((t) => t.status === 'in_progress'),
    completed: tasks.filter((t) => t.status === 'completed'),
    blocked: tasks.filter((t) => t.status === 'blocked'),
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tasks ({tasks.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {Object.entries(taskGroups).map(([status, statusTasks]) => {
          if (statusTasks.length === 0) return null;

          return (
            <div key={status} className="space-y-3">
              <h3 className="text-sm font-semibold capitalize text-muted-foreground">
                {status.replace('_', ' ')} ({statusTasks.length})
              </h3>
              <div className="space-y-2">
                {statusTasks.map((task) => {
                  // Use assignedToName from task if available, otherwise lookup in orgMembers (P1-026)
                  const assignedMember = task.assignedTo
                    ? (task.assignedToName
                        ? { id: task.assignedTo, name: task.assignedToName }
                        : orgMembers.find((m) => m.id === task.assignedTo))
                    : null;
                  const isAssigning = assigningTaskId === task.id;

                  return (
                    <div
                      key={task.id}
                      className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted/30 transition-colors"
                    >
                      <Checkbox
                        checked={task.status === 'completed'}
                        disabled
                        className="mt-1"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium">{task.title}</p>
                          <Badge variant="outline" className="text-xs">
                            {task.taskType.replace('_', ' ')}
                          </Badge>
                          <Badge
                            variant={
                              task.priority === 'high'
                                ? 'destructive'
                                : task.priority === 'medium'
                                ? 'default'
                                : 'secondary'
                            }
                            className="text-xs"
                          >
                            {task.priority}
                          </Badge>
                        </div>
                        {task.description && (
                          <p className="text-xs text-muted-foreground">{task.description}</p>
                        )}
                        {/* Task Assignment (P1-026) */}
                        <div className="flex items-center gap-2 mt-2">
                          <Select
                            value={task.assignedTo || 'unassigned'}
                            onValueChange={(value) => {
                              handleAssignTask(
                                task.id,
                                value === 'unassigned' ? null : value
                              );
                            }}
                            disabled={isAssigning}
                          >
                            <SelectTrigger className="w-[200px] h-7 text-xs">
                              <div className="flex items-center gap-2">
                                {isAssigning ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : assignedMember ? (
                                  <User className="h-3 w-3" />
                                ) : (
                                  <UserCircle className="h-3 w-3" />
                                )}
                                <SelectValue
                                  placeholder={
                                    assignedMember
                                      ? assignedMember.name
                                      : 'Unassigned'
                                  }
                                />
                              </div>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="unassigned">
                                <div className="flex items-center gap-2">
                                  <UserCircle className="h-4 w-4" />
                                  <span>Unassigned</span>
                                </div>
                              </SelectItem>
                              {orgMembers.map((member) => (
                                <SelectItem key={member.id} value={member.id}>
                                  <div className="flex items-center gap-2">
                                    <User className="h-4 w-4" />
                                    <span>{member.name}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {assignedMember && (
                            <Badge variant="secondary" className="text-xs">
                              Assigned to {assignedMember.name}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

