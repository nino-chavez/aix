'use client';

/**
 * Client Engagement Switcher Component
 * Dropdown for switching between client engagements in multi-client consultant workflows
 */

import { useState } from 'react';
import { Check, ChevronsUpDown, Briefcase, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useClientEngagement } from '@/lib/context/ClientEngagementContext';
import type { ClientEngagement } from '@/types/client-engagement';

interface ClientEngagementSwitcherProps {
  collapsed?: boolean;
}

export function ClientEngagementSwitcher({ collapsed = false }: ClientEngagementSwitcherProps) {
  const { selectedEngagement, engagements, setSelectedEngagement, isLoading } = useClientEngagement();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleSelectEngagement = (engagement: ClientEngagement | null) => {
    setSelectedEngagement(engagement);
    setOpen(false);
  };

  const handleCreateNew = () => {
    setOpen(false);
    router.push('/dashboard/clients?create=true');
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2">
        <Briefcase className="h-4 w-4 text-white/40 animate-pulse" />
        {!collapsed && <span className="text-sm text-white/40">Loading...</span>}
      </div>
    );
  }

  // Group engagements by status
  const activeEngagements = engagements.filter(e => e.status === 'active');
  const archivedEngagements = engagements.filter(e => e.status === 'archived');
  const completedEngagements = engagements.filter(e => e.status === 'completed');

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          role="combobox"
          aria-expanded={open}
          aria-label="Select client engagement"
          className={cn(
            'w-full justify-between text-white/70 hover:text-white hover:bg-white/10',
            collapsed ? 'px-2' : 'px-3'
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Briefcase className="h-4 w-4 flex-shrink-0" />
            {!collapsed && (
              <span className="truncate text-sm">
                {selectedEngagement ? selectedEngagement.name : 'Select Client'}
              </span>
            )}
          </div>
          {!collapsed && <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search engagements..." />
          <CommandList>
            <CommandEmpty>No engagements found.</CommandEmpty>

            {/* Create New Engagement */}
            <CommandGroup>
              <CommandItem onSelect={handleCreateNew}>
                <Plus className="mr-2 h-4 w-4" />
                <span>Create New Engagement</span>
              </CommandItem>
            </CommandGroup>

            {/* Active Engagements */}
            {activeEngagements.length > 0 && (
              <CommandGroup heading="Active Engagements">
                {activeEngagements.map((engagement) => (
                  <CommandItem
                    key={engagement.id}
                    value={engagement.name}
                    onSelect={() => handleSelectEngagement(engagement)}
                  >
                    <Briefcase className="mr-2 h-4 w-4 text-green-500" />
                    <div className="flex-1 min-w-0">
                      <div className="truncate">{engagement.name}</div>
                      {engagement.industry_category && (
                        <div className="text-xs text-muted-foreground truncate">
                          {engagement.industry_category}
                        </div>
                      )}
                    </div>
                    {selectedEngagement?.id === engagement.id && (
                      <Check className="ml-2 h-4 w-4" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Completed Engagements */}
            {completedEngagements.length > 0 && (
              <CommandGroup heading="Completed">
                {completedEngagements.map((engagement) => (
                  <CommandItem
                    key={engagement.id}
                    value={engagement.name}
                    onSelect={() => handleSelectEngagement(engagement)}
                  >
                    <Briefcase className="mr-2 h-4 w-4 text-blue-500" />
                    <div className="flex-1 min-w-0">
                      <div className="truncate">{engagement.name}</div>
                      {engagement.industry_category && (
                        <div className="text-xs text-muted-foreground truncate">
                          {engagement.industry_category}
                        </div>
                      )}
                    </div>
                    {selectedEngagement?.id === engagement.id && (
                      <Check className="ml-2 h-4 w-4" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Archived Engagements */}
            {archivedEngagements.length > 0 && (
              <CommandGroup heading="Archived">
                {archivedEngagements.map((engagement) => (
                  <CommandItem
                    key={engagement.id}
                    value={engagement.name}
                    onSelect={() => handleSelectEngagement(engagement)}
                  >
                    <Briefcase className="mr-2 h-4 w-4 text-gray-500" />
                    <div className="flex-1 min-w-0">
                      <div className="truncate">{engagement.name}</div>
                      {engagement.industry_category && (
                        <div className="text-xs text-muted-foreground truncate">
                          {engagement.industry_category}
                        </div>
                      )}
                    </div>
                    {selectedEngagement?.id === engagement.id && (
                      <Check className="ml-2 h-4 w-4" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {engagements.length === 0 && (
              <CommandGroup>
                <CommandItem onSelect={handleCreateNew}>
                  <Plus className="mr-2 h-4 w-4" />
                  <span>Create your first engagement</span>
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

