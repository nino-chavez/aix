/**
 * Tests for MetricsCard component
 */

import { render } from '@testing-library/react';
import * as RTL from '@testing-library/react';
import { MetricsCard } from '@/components/dashboard/analytics/MetricsCard';
import { BarChart3Icon } from 'lucide-react';

const { screen } = RTL;

describe('MetricsCard', () => {
  it('should render label and value', () => {
    render(
      <MetricsCard
        label="Total Citations"
        value="2,847"
      />
    );

    expect(screen.getByText('Total Citations')).toBeInTheDocument();
    expect(screen.getByText('2,847')).toBeInTheDocument();
  });

  it('should render subtitle when provided', () => {
    render(
      <MetricsCard
        label="Total Citations"
        value="2,847"
        subtitle="from 156 queries"
      />
    );

    expect(screen.getByText('from 156 queries')).toBeInTheDocument();
  });

  it('should render icon when provided', () => {
    render(
      <MetricsCard
        label="Total Citations"
        value="2,847"
        icon={<BarChart3Icon data-testid="chart-icon" />}
      />
    );

    expect(screen.getByTestId('chart-icon')).toBeInTheDocument();
  });

  it('should display positive trend with green color', () => {
    render(
      <MetricsCard
        label="Total Citations"
        value="2,847"
        trend={12.5}
        trendLabel="vs prev period"
      />
    );

    const trendElement = screen.getByText(/12\.5%/);
    expect(trendElement).toBeInTheDocument();
    expect(trendElement).toHaveClass('text-green-600');
  });

  it('should display negative trend with red color', () => {
    render(
      <MetricsCard
        label="Avg Cost"
        value="$0.038"
        trend={-5.2}
        trendLabel="vs prev period"
      />
    );

    const trendElement = screen.getByText(/-5\.2%/);
    expect(trendElement).toBeInTheDocument();
    expect(trendElement).toHaveClass('text-red-600');
  });

  it('should display zero trend with muted color', () => {
    render(
      <MetricsCard
        label="Queries"
        value="156"
        trend={0}
        trendLabel="vs prev period"
      />
    );

    const trendElement = screen.getByText(/0\.0%/);
    expect(trendElement).toBeInTheDocument();
    expect(trendElement).toHaveClass('text-muted-foreground');
  });

  it('should render trend label when provided', () => {
    render(
      <MetricsCard
        label="Total Citations"
        value="2,847"
        trend={12.5}
        trendLabel="compared to last month"
      />
    );

    expect(screen.getByText('compared to last month')).toBeInTheDocument();
  });

  it('should not render trend indicators when trend is undefined', () => {
    const { container } = render(
      <MetricsCard
        label="Active Providers"
        value="4/4"
      />
    );

    // Should not have any trend percentage text
    expect(container.textContent).not.toMatch(/%/);
  });

  it('should handle numeric values', () => {
    render(
      <MetricsCard
        label="Total Citations"
        value={2847}
      />
    );

    expect(screen.getByText('2847')).toBeInTheDocument();
  });
});
