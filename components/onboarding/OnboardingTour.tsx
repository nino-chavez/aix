/**
 * Onboarding Tour Component
 * Guides new users through key features of AIQ
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { X, ArrowRight, ArrowLeft, SkipForward } from 'lucide-react';
import { ONBOARDING_STEPS, type OnboardingStep } from '@/lib/config/onboarding-steps';
import {
  getOnboardingProgress,
  completeOnboardingStep,
  dismissOnboarding,
  initializeOnboarding,
} from '@/lib/services/onboarding-service';

export function OnboardingTour() {
  const router = useRouter();
  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState<OnboardingStep | null>(null);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Load onboarding progress
  useEffect(() => {
    async function loadProgress() {
      try {
        let progress = await getOnboardingProgress();

        // Initialize if no progress exists
        if (!progress) {
          progress = await initializeOnboarding();
        }

        // Don't show if dismissed or completed
        if (progress.dismissed || progress.isCompleted) {
          setLoading(false);
          return;
        }

        setCompletedSteps(progress.completedSteps);
        const step = ONBOARDING_STEPS.find((s) => s.id === progress.currentStep);

        if (step) {
          setCurrentStep(step);

          // Navigate to step's target route if specified and not already there
          if (step.targetRoute && pathname !== step.targetRoute) {
            router.push(step.targetRoute);
          }

          setOpen(true);
        }
      } catch (error) {
        console.error('Failed to load onboarding progress:', error);
      } finally {
        setLoading(false);
      }
    }

    loadProgress();
  }, [pathname, router]);

  const handleNext = async () => {
    if (!currentStep) return;

    try {
      await completeOnboardingStep(currentStep.id);

      const currentIndex = ONBOARDING_STEPS.findIndex((s) => s.id === currentStep.id);
      const nextStep = ONBOARDING_STEPS[currentIndex + 1];

      if (nextStep) {
        setCompletedSteps([...completedSteps, currentStep.id]);
        setCurrentStep(nextStep);

        // Navigate to next step's route
        if (nextStep.targetRoute && pathname !== nextStep.targetRoute) {
          router.push(nextStep.targetRoute);
        }
      } else {
        // Tour completed
        setOpen(false);
      }
    } catch (error) {
      console.error('Failed to complete onboarding step:', error);
    }
  };

  const handlePrevious = () => {
    if (!currentStep) return;

    const currentIndex = ONBOARDING_STEPS.findIndex((s) => s.id === currentStep.id);
    const previousStep = ONBOARDING_STEPS[currentIndex - 1];

    if (previousStep) {
      setCurrentStep(previousStep);

      if (previousStep.targetRoute) {
        router.push(previousStep.targetRoute);
      }
    }
  };

  const handleSkip = async () => {
    try {
      await dismissOnboarding();
      setOpen(false);
    } catch (error) {
      console.error('Failed to dismiss onboarding:', error);
    }
  };

  const handleAction = () => {
    if (!currentStep?.action) return;

    switch (currentStep.action.type) {
      case 'navigate':
        if (currentStep.action.value) {
          router.push(currentStep.action.value);
        }
        break;
      case 'demo':
        // Trigger demo action (e.g., fill example query)
        window.dispatchEvent(
          new CustomEvent('onboarding-demo', {
            detail: { action: currentStep.action.value },
          })
        );
        break;
    }
  };

  if (loading || !currentStep) return null;

  const currentIndex = ONBOARDING_STEPS.findIndex((s) => s.id === currentStep.id);
  const progress = ((currentIndex + 1) / ONBOARDING_STEPS.length) * 100;
  const isFirstStep = currentIndex === 0;
  const isLastStep = currentIndex === ONBOARDING_STEPS.length - 1;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>{currentStep.title}</DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSkip}
              className="h-6 w-6 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription>{currentStep.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Step {currentIndex + 1} of {ONBOARDING_STEPS.length}
              </span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {currentStep.action && (
            <Button
              onClick={handleAction}
              variant="outline"
              className="w-full"
            >
              {currentStep.action.label}
            </Button>
          )}
        </div>

        <DialogFooter className="flex-row items-center justify-between">
          <div>
            {currentStep.skippable && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSkip}
              >
                <SkipForward className="h-4 w-4 mr-2" />
                Skip Tour
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isFirstStep && (
              <Button
                variant="outline"
                onClick={handlePrevious}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            )}
            <Button onClick={handleNext}>
              {isLastStep ? 'Complete' : 'Next'}
              {!isLastStep && <ArrowRight className="h-4 w-4 ml-2" />}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

