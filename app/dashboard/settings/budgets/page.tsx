// import { Card } from '@/components/ui/card';

export const dynamic = 'force-dynamic';


export const metadata = {
  title: 'Budget Settings | AIQ',
  description: 'Set spending limits and alerts',
};

export default function BudgetsSettingsPage() {
  return (
    <div className="space-y-6">
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-2 text-white">Budget Configuration</h2>
          <p className="text-white/70">
            Set monthly spending limits and configure budget alerts
          </p>
        </div>

        <div className="text-center py-12 text-white/70">
          <p className="text-lg mb-2">Budget configuration coming soon</p>
          <p className="text-sm">
            Set limits, receive alerts, and manage spending per organization
          </p>
        </div>
      </div>
    </div>
  );
}
