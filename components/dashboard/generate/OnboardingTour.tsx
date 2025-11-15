'use client';

/**
 * Onboarding Tour Component
 * Shows tooltips for first-time users on the Generate Queries page
 */

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TourStep {
  id: string;
  target: string; // CSS selector
  title: string;
  content: string;
  position: 'top' | 'bottom' | 'left' | 'right';
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'url-input',
    target: '[data-tour="url-input"]',
    title: 'Start with a URL',
    content: 'Paste any URL and AIQ will automatically analyze the content to generate relevant queries. This is the fastest way to get started!',
    position: 'bottom',
  },
  {
    id: 'query-count',
    target: '[data-tour="query-count"]',
    title: 'Adjust Query Count',
    content: 'Use the slider to choose how many queries to generate (10-100). The cost calculator shows you the estimated price in real-time.',
    position: 'bottom',
  },
  {
    id: 'preview',
    target: '[data-tour="preview"]',
    title: 'Live Preview',
    content: 'See a preview of 3 sample queries as you configure settings. Click refresh to regenerate samples.',
    position: 'top',
  },
  {
    id: 'advanced-options',
    target: '[data-tour="advanced-options"]',
    title: 'Advanced Options',
    content: 'Need more control? Click here to customize industry, personas, journey stages, and crawl settings.',
    position: 'top',
  },
  {
    id: 'generate-button',
    target: '[data-tour="generate-button"]',
    title: 'Generate Queries',
    content: 'When ready, click this button (or press ⌘+Enter) to generate your queries. You can save them as a library set or execute immediately.',
    position: 'top',
  },
  {
    id: 'templates',
    target: '[data-tour="templates"]',
    title: 'Save as Template',
    content: 'Frequently use the same configuration? Save it as a template for quick access next time!',
    position: 'bottom',
  },
];

const STORAGE_KEY = 'aiq-generate-queries-tour-completed';

export function OnboardingTour() {
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [tourCompleted, setTourCompleted] = useState(true);

  useEffect(() => {
    // Check if tour has been completed
    const completed = localStorage.getItem(STORAGE_KEY);
    if (!completed) {
      setTourCompleted(false);
      // Show tour after a brief delay
      setTimeout(() => setIsActive(true), 1000);
    }
  }, []);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeTour();
    }
  };

  const handleSkip = () => {
    completeTour();
  };

  const completeTour = () => {
    setIsActive(false);
    setTourCompleted(true);
    localStorage.setItem(STORAGE_KEY, 'true');
  };

  if (tourCompleted || !isActive) return null;

  const step = TOUR_STEPS[currentStep];

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/60 z-40 animate-fadeIn" />

      {/* Tooltip */}
      <div
        className="fixed z-50"
        style={{
          // Position will be calculated dynamically
          // For now, centered as fallback
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div className="bg-gradient-to-br from-brand-500 to-purple-600 p-[2px] rounded-lg shadow-2xl max-w-sm animate-fadeIn">
          <div className="bg-gray-900 rounded-lg p-5">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 text-xs font-bold">
                    {currentStep + 1}
                  </span>
                  <h3 className="text-base font-semibold text-white">{step.title}</h3>
                </div>
                <p className="text-sm text-gray-300 leading-relaxed">{step.content}</p>
              </div>
              <button
                onClick={handleSkip}
                className="ml-2 p-1 hover:bg-white/10 rounded transition-colors"
                title="Skip tour"
              >
                <X className="h-4 w-4 text-gray-400" />
              </button>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-700">
              <div className="flex gap-1">
                {TOUR_STEPS.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 w-1.5 rounded-full transition-all ${
                      idx === currentStep
                        ? 'bg-brand-400 w-4'
                        : idx < currentStep
                        ? 'bg-brand-600'
                        : 'bg-gray-600'
                    }`}
                  />
                ))}
              </div>

              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSkip}
                  className="text-gray-400 hover:text-white"
                >
                  Skip Tour
                </Button>
                <Button
                  size="sm"
                  onClick={handleNext}
                  className="bg-brand-500 hover:bg-brand-600 text-white"
                >
                  {currentStep === TOUR_STEPS.length - 1 ? 'Got it!' : 'Next'}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Arrow pointer */}
        <div
          className={`absolute w-0 h-0 border-8 ${
            step.position === 'bottom'
              ? 'border-b-brand-500 border-t-transparent border-l-transparent border-r-transparent -top-4 left-1/2 -translate-x-1/2'
              : step.position === 'top'
              ? 'border-t-brand-500 border-b-transparent border-l-transparent border-r-transparent -bottom-4 left-1/2 -translate-x-1/2'
              : ''
          }`}
        />
      </div>

      {/* Keyboard shortcut hint */}
      <div className="fixed bottom-4 right-4 z-50 bg-gray-900 border border-brand-500/30 rounded-lg px-4 py-2 text-xs text-gray-400 animate-fadeIn">
        Press <kbd className="px-1.5 py-0.5 bg-white/10 border border-white/20 rounded font-mono">Esc</kbd> to skip
      </div>
    </>
  );
}
