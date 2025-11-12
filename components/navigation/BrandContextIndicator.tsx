'use client';

/**
 * Brand Context Indicator
 * Shows which brand is currently selected for filtering
 */

import { Building2, Users, X } from 'lucide-react';
import { useBrand } from '@/lib/context/BrandContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface BrandContextIndicatorProps {
  className?: string;
  showDismiss?: boolean;
}

export function BrandContextIndicator({ className, showDismiss = false }: BrandContextIndicatorProps) {
  const { selectedBrand, setSelectedBrand } = useBrand();

  // Don't show indicator if viewing all brands
  if (!selectedBrand) {
    return null;
  }

  return (
    <div
      className={`flex items-center justify-between gap-3 px-4 py-2 bg-blue-500/10 border-l-4 border-blue-500 rounded-r-lg ${className || ''}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <Building2 className="h-4 w-4 text-blue-400 flex-shrink-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-blue-300">
              Viewing data for:
            </span>
            <span className="text-sm font-semibold text-white truncate">
              {selectedBrand.brand_name}
            </span>
          </div>
          {selectedBrand.industry_category && (
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant="outline" className="text-xs text-blue-300 border-blue-400">
                {selectedBrand.industry_category}
              </Badge>
              {selectedBrand.client_type && (
                <span className="text-xs text-blue-400/70 capitalize">
                  {selectedBrand.client_type.replace('_', ' ')}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {showDismiss && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedBrand(null)}
          className="text-blue-300 hover:text-white hover:bg-blue-500/20 flex-shrink-0"
        >
          <Users className="h-4 w-4 mr-2" />
          View All Brands
        </Button>
      )}
    </div>
  );
}

/**
 * Minimal version for compact spaces
 */
export function BrandContextBadge() {
  const { selectedBrand } = useBrand();

  if (!selectedBrand) {
    return (
      <Badge variant="outline" className="text-xs">
        <Users className="h-3 w-3 mr-1" />
        All Brands
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="text-xs">
      <Building2 className="h-3 w-3 mr-1" />
      {selectedBrand.brand_name}
    </Badge>
  );
}
