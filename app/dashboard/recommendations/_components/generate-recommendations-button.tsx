/**
 * Generate Recommendations Button with Dialog
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, Loader2 } from 'lucide-react';
import { generateRecommendations } from '@/app/actions/query-recommendations';
import { useRouter } from 'next/navigation';

export function GenerateRecommendationsButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [formData, setFormData] = useState({
    industry: '',
    goals: '',
    department: '',
    persona: '',
  });

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const result = await generateRecommendations({
        context: formData,
        count: 10,
        types: ['ai_generated', 'trending', 'performance_based'],
      });

      if (result.success) {
        setOpen(false);
        router.refresh();
      } else {
        alert(result.error || 'Failed to generate recommendations');
      }
    } catch {
      alert('An unexpected error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Sparkles className="mr-2 h-4 w-4" />
          Generate Recommendations
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Generate AI Recommendations</DialogTitle>
          <DialogDescription>
            Provide context about your business to get personalized query recommendations.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="industry">Industry</Label>
            <Input
              id="industry"
              placeholder="e.g., SaaS, E-commerce, Healthcare"
              value={formData.industry}
              onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="goals">Business Goals</Label>
            <Textarea
              id="goals"
              placeholder="e.g., Increase brand awareness, Generate leads, Improve SEO"
              value={formData.goals}
              onChange={(e) => setFormData({ ...formData, goals: e.target.value })}
              rows={3}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="department">Department (Optional)</Label>
            <Input
              id="department"
              placeholder="e.g., Marketing, Sales, Product"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="persona">Target Persona (Optional)</Label>
            <Input
              id="persona"
              placeholder="e.g., CTO, Marketing Manager, Developer"
              value={formData.persona}
              onChange={(e) => setFormData({ ...formData, persona: e.target.value })}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleGenerate} disabled={isGenerating || !formData.industry}>
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
