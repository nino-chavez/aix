import { ModelConfigurationSettings } from '@/components/settings/ModelConfigurationSettings';

export const metadata = {
  title: 'Model Configuration | Settings | AIQ',
  description: 'Configure AI models per feature and optimize costs',
};

export default function ModelsSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Model Configuration</h2>
        <p className="text-muted-foreground">
          Configure which AI models to use for different features. Optimize for cost or performance based on your needs.
        </p>
      </div>

      <ModelConfigurationSettings />
    </div>
  );
}
