/**
 * Brand Watchlist Component
 *
 * Manage the list of brands to track.
 */

import { getBrands } from '@/app/actions/brands';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AddBrandDialog } from './AddBrandDialog';
import { EditBrandDialog } from './EditBrandDialog';
import { DeleteBrandDialog } from './DeleteBrandDialog';
import { Building2, Plus } from 'lucide-react';

export async function BrandWatchlist() {
  const result = await getBrands();

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Brand Watchlist</CardTitle>
          <CardDescription>
            Manage brands to track in LLM responses
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load brands'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const brands = result.data;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Brand Watchlist</CardTitle>
            <CardDescription>
              Manage brands to track in LLM responses
            </CardDescription>
          </div>
          <AddBrandDialog>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Brand
            </Button>
          </AddBrandDialog>
        </div>
      </CardHeader>
      <CardContent>
        {brands.length === 0 ? (
          <div className="text-center py-8">
            <Building2 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No brands yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add brands to your watchlist to start tracking mentions in AI
              responses.
            </p>
            <AddBrandDialog>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Brand
              </Button>
            </AddBrandDialog>
          </div>
        ) : (
          <div className="space-y-3">
            {brands.map((brand) => (
              <div
                key={brand.id}
                className="flex items-center justify-between border rounded-lg p-4"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{brand.brand_name}</h3>
                    {brand.is_your_brand && (
                      <Badge variant="default" className="text-xs">
                        Your Brand
                      </Badge>
                    )}
                    {brand.is_competitor && (
                      <Badge variant="secondary" className="text-xs">
                        Competitor
                      </Badge>
                    )}
                    {brand.category && (
                      <Badge variant="outline" className="text-xs">
                        {brand.category}
                      </Badge>
                    )}
                  </div>
                  {brand.description && (
                    <p className="text-sm text-muted-foreground mb-2">
                      {brand.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    {brand.domain && <span>Domain: {brand.domain}</span>}
                    {brand.aliases && brand.aliases.length > 0 && (
                      <span>
                        Aliases: {brand.aliases.slice(0, 3).join(', ')}
                        {brand.aliases.length > 3 &&
                          ` +${brand.aliases.length - 3} more`}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <EditBrandDialog brand={brand}>
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                  </EditBrandDialog>
                  <DeleteBrandDialog brandId={brand.id} brandName={brand.brand_name}>
                    <Button variant="outline" size="sm">
                      Delete
                    </Button>
                  </DeleteBrandDialog>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
