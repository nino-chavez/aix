'use client'

import { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Home, List } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// Import slide components
import { ElevatorPitchSlide } from './slides/01-elevator-pitch'
import { TheProblemSlide } from './slides/02-the-problem'
import { TheOpportunitySlide } from './slides/03-the-opportunity'
import { SecretWeaponSlide } from './slides/04-secret-weapon'
import { CompetitiveAdvantageSlide } from './slides/05-competitive-advantage'
import { BusinessCaseSlide } from './slides/06-business-case'
import { ServiceOfferingSlide } from './slides/07-service-offering'
import { LaunchPlanSlide } from './slides/08-launch-plan'
import { SuccessMetricsSlide } from './slides/09-success-metrics'
import { TheAskSlide } from './slides/10-the-ask'
import { NextStepsSlide } from './slides/11-next-steps'

const slides = [
  { id: 'elevator-pitch', title: 'AIQ Strategy Kit', component: ElevatorPitchSlide },
  { id: 'the-problem', title: 'The Problem', component: TheProblemSlide },
  { id: 'the-opportunity', title: 'The Opportunity', component: TheOpportunitySlide },
  { id: 'secret-weapon', title: 'The Secret Weapon', component: SecretWeaponSlide },
  { id: 'competitive-advantage', title: 'Competitive Advantage', component: CompetitiveAdvantageSlide },
  { id: 'business-case', title: 'Business Case', component: BusinessCaseSlide },
  { id: 'service-offering', title: 'Service Offering', component: ServiceOfferingSlide },
  { id: 'launch-plan', title: '90-Day Launch Plan', component: LaunchPlanSlide },
  { id: 'success-metrics', title: 'Success Metrics', component: SuccessMetricsSlide },
  { id: 'the-ask', title: 'The Ask', component: TheAskSlide },
  { id: 'next-steps', title: 'Next Steps', component: NextStepsSlide },
]

export function StrategyDeck() {
  const [currentSlide, setCurrentSlide] = useState(0)
  const [showTableOfContents, setShowTableOfContents] = useState(false)

  const goToSlide = useCallback((index: number) => {
    if (index >= 0 && index < slides.length) {
      setCurrentSlide(index)
      setShowTableOfContents(false)
      // Scroll to top when changing slides
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [])

  const nextSlide = useCallback(() => {
    goToSlide(currentSlide + 1)
  }, [currentSlide, goToSlide])

  const prevSlide = useCallback(() => {
    goToSlide(currentSlide - 1)
  }, [currentSlide, goToSlide])

  const goToFirstSlide = useCallback(() => {
    goToSlide(0)
  }, [goToSlide])

  const goToLastSlide = useCallback(() => {
    goToSlide(slides.length - 1)
  }, [goToSlide])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        nextSlide()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prevSlide()
      } else if (e.key === 'Home') {
        e.preventDefault()
        goToFirstSlide()
      } else if (e.key === 'End') {
        e.preventDefault()
        goToLastSlide()
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setShowTableOfContents(!showTableOfContents)
      } else if (e.key === 'Escape') {
        setShowTableOfContents(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [nextSlide, prevSlide, goToFirstSlide, goToLastSlide, showTableOfContents])

  const CurrentSlideComponent = slides[currentSlide].component

  return (
    <div className="relative min-h-screen w-screen bg-bg-primary text-text-primary">
      {/* Main Slide */}
      <div className="min-h-screen w-full flex items-start justify-center p-8 md:p-16 pb-32">
        <div className="w-full flex items-center justify-center min-h-[calc(100vh-8rem)]">
          <CurrentSlideComponent />
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-6 z-40">
        {/* Previous Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={prevSlide}
          disabled={currentSlide === 0}
          className="h-10 w-10 rounded-full bg-bg-secondary/50 backdrop-blur-sm hover:bg-bg-secondary disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        {/* Progress Dots */}
        <div className="flex items-center gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={cn(
                'h-2 rounded-full transition-all duration-300',
                index === currentSlide
                  ? 'w-8 bg-brand-500'
                  : 'w-2 bg-text-muted hover:bg-text-secondary'
              )}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        {/* Next Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={nextSlide}
          disabled={currentSlide === slides.length - 1}
          className="h-10 w-10 rounded-full bg-bg-secondary/50 backdrop-blur-sm hover:bg-bg-secondary disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {/* Top Navigation */}
      <div className="fixed top-8 left-1/2 -translate-x-1/2 flex items-center gap-4 z-40">
        <div className="text-body-sm text-text-secondary">
          {currentSlide + 1} / {slides.length}
        </div>
      </div>

      {/* Top Right Controls */}
      <div className="fixed top-8 right-8 flex items-center gap-2 z-40">
        <Button
          variant="ghost"
          size="sm"
          onClick={goToFirstSlide}
          className="h-9 bg-bg-secondary/50 backdrop-blur-sm hover:bg-bg-secondary"
        >
          <Home className="h-4 w-4 mr-2" />
          Home
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowTableOfContents(!showTableOfContents)}
          className="h-9 bg-bg-secondary/50 backdrop-blur-sm hover:bg-bg-secondary"
        >
          <List className="h-4 w-4 mr-2" />
          Contents
        </Button>
      </div>

      {/* Table of Contents Overlay */}
      {showTableOfContents && (
        <div
          className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={() => setShowTableOfContents(false)}
        >
          <div
            className="bg-bg-secondary border border-border rounded-2xl p-8 max-w-2xl w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-heading-lg mb-6">Table of Contents</h2>
            <div className="space-y-2">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  onClick={() => goToSlide(index)}
                  className={cn(
                    'w-full text-left px-4 py-3 rounded-lg transition-colors',
                    index === currentSlide
                      ? 'bg-brand-500 text-white'
                      : 'hover:bg-bg-tertiary text-text-secondary hover:text-text-primary'
                  )}
                >
                  <div className="flex items-center gap-4">
                    <span className="text-body-sm opacity-60">{index + 1}</span>
                    <span className="text-body-md">{slide.title}</span>
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-6 pt-6 border-t border-border">
              <p className="text-body-sm text-text-muted">
                Use ← → arrow keys to navigate • Press Esc to close
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Hint */}
      <div className="fixed bottom-8 right-8 text-body-xs text-text-muted z-40">
        Use ← → to navigate
      </div>
    </div>
  )
}
