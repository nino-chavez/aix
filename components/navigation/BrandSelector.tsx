'use client';

/**
 * Brand Selector Component
 * Dropdown for switching between brands in multi-brand consultant workflows
 */

import { useState } from 'react';
import { Check, ChevronsUpDown, Building2, Briefcase, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useBrand } from '@/lib/context/BrandContext';
import type { Brand, BrandGroup } from '@/types/brands';

interface BrandSelectorProps {
  collapsed?: boolean;
}

export function BrandSelector({ collapsed = false }: BrandSelectorProps) {
  const { selectedBrand, selectedGroup, brands, groups, setSelectedBrand, setSelectedGroup, isLoading } = useBrand();
  const [open, setOpen] = useState(false);

  // Group brands by type
  const yourBrands = brands.filter(b => b.is_your_brand);
  const consultingClients = brands.filter(b => b.client_type === 'consulting_client');
  const competitors = brands.filter(b => b.is_competitor);
  const otherBrands = brands.filter(
    b => !b.is_your_brand && b.client_type !== 'consulting_client' && !b.is_competitor
  );

  const handleSelectBrand = (brand: Brand | null) => {
    setSelectedBrand(brand);
    setOpen(false);
  };

  const handleSelectGroup = (group: BrandGroup | null) => {
    setSelectedGroup(group);
    setOpen(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2">
        <Building2 className="h-4 w-4 text-white/40 animate-pulse" />
        {!collapsed && <span className="text-sm text-white/40">Loading...</span>}
      </div>
    );
  }

  if (brands.length === 0) {
    return null; // Don't show selector if no brands configured
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          role="combobox"
          aria-expanded={open}
          aria-label="Select brand"
          className={cn(
            'w-full justify-between text-white/70 hover:text-white hover:bg-white/10',
            collapsed ? 'px-2' : 'px-3'
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Building2 className="h-4 w-4 flex-shrink-0" />
            {!collapsed && (
              <span className="truncate text-sm">
                {selectedGroup ? selectedGroup.name : selectedBrand ? selectedBrand.brand_name : 'All Brands'}
              </span>
            )}
          </div>
          {!collapsed && <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search brands..." />
          <CommandList>
            <CommandEmpty>No brands found.</CommandEmpty>

            {/* All Brands (Portfolio View) */}
            <CommandGroup heading="View">
              <CommandItem onSelect={() => {
                handleSelectBrand(null);
                handleSelectGroup(null);
              }}>
                <Users className="mr-2 h-4 w-4" />
                <span>All Brands (Portfolio)</span>
                {!selectedBrand && !selectedGroup && <Check className="ml-auto h-4 w-4" />}
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            {/* Your Brands */}
            {yourBrands.length > 0 && (
              <CommandGroup heading="Your Brand">
                {yourBrands.map((brand) => (
                  <CommandItem
                    key={brand.id}
                    value={brand.brand_name}
                    onSelect={() => handleSelectBrand(brand)}
                  >
                    <Building2 className="mr-2 h-4 w-4 text-blue-500" />
                    <span>{brand.brand_name}</span>
                    {brand.industry_category && (
                      <span className="ml-auto text-xs text-muted-foreground">
                        {brand.industry_category}
                      </span>
                    )}
                    {selectedBrand?.id === brand.id && <Check className="ml-2 h-4 w-4" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Consulting Clients */}
            {consultingClients.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Consulting Clients">
                  {consultingClients.map((brand) => (
                    <CommandItem
                      key={brand.id}
                      value={brand.brand_name}
                      onSelect={() => handleSelectBrand(brand)}
                    >
                      <Briefcase className="mr-2 h-4 w-4 text-green-500" />
                      <span>{brand.brand_name}</span>
                      {brand.industry_category && (
                        <span className="ml-auto text-xs text-muted-foreground">
                          {brand.industry_category}
                        </span>
                      )}
                      {selectedBrand?.id === brand.id && <Check className="ml-2 h-4 w-4" />}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            {/* Competitors */}
            {competitors.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Competitors">
                  {competitors.map((brand) => (
                    <CommandItem
                      key={brand.id}
                      value={brand.brand_name}
                      onSelect={() => handleSelectBrand(brand)}
                    >
                      <Building2 className="mr-2 h-4 w-4 text-red-500" />
                      <span>{brand.brand_name}</span>
                      {brand.industry_category && (
                        <span className="ml-auto text-xs text-muted-foreground">
                          {brand.industry_category}
                        </span>
                      )}
                      {selectedBrand?.id === brand.id && <Check className="ml-2 h-4 w-4" />}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            {/* Other Brands */}
            {otherBrands.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Other Brands">
                  {otherBrands.map((brand) => (
                    <CommandItem
                      key={brand.id}
                      value={brand.brand_name}
                      onSelect={() => handleSelectBrand(brand)}
                    >
                      <Building2 className="mr-2 h-4 w-4 text-gray-500" />
                      <span>{brand.brand_name}</span>
                      {brand.industry_category && (
                        <span className="ml-auto text-xs text-muted-foreground">
                          {brand.industry_category}
                        </span>
                      )}
                      {selectedBrand?.id === brand.id && <Check className="ml-2 h-4 w-4" />}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            {/* Brand Groups (if any) */}
            {groups.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Brand Groups">
                  {groups.map((group) => (
                    <CommandItem
                      key={group.id}
                      value={group.name}
                      onSelect={() => handleSelectGroup(group)}
                    >
                      <Users className="mr-2 h-4 w-4" style={{ color: group.color }} />
                      <span>{group.name}</span>
                      {selectedGroup?.id === group.id && <Check className="ml-auto h-4 w-4" />}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
