import { Card } from '@/components/ui/card';

export const metadata = {
  title: 'API Keys | AEO/GEO Analytics',
  description: 'Configure LLM provider API keys',
};

export default function ApiKeysSettingsPage() {
  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-2">API Keys</h2>
          <p className="text-muted-foreground">
            Configure API keys for LLM providers (Anthropic, OpenAI, Google, Perplexity)
          </p>
        </div>

        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg mb-2">API key management coming soon</p>
          <p className="text-sm">
            Securely store and manage encrypted API keys per organization
          </p>
        </div>
      </Card>
    </div>
  );
}
