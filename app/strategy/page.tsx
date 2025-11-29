import { Metadata } from 'next'
import { StrategyDeck } from '@/components/strategy/strategy-deck'

export const metadata: Metadata = {
  title: 'AIX Strategy Kit | Executive Briefing',
  description: 'Complete strategy deck for AIX platform investment and go-to-market approach',
}

export default function StrategyPage() {
  return <StrategyDeck />
}
