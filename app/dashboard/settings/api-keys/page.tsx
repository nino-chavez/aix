import { getApiKeys } from '@/app/actions/api-keys';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { ApiKeyManager } from '@/components/settings/ApiKeyManager';
import { Card } from '@/components/ui/card';

export const metadata = {
  title: 'API Keys | AEO/GEO Analytics',
  description: 'Configure LLM provider API keys',
};

export const dynamic = 'force-dynamic';

export default async function ApiKeysSettingsPage() {
  const [{ data: apiKeys, error }, { role }] = await Promise.all([
    getApiKeys(),
    getUserOrgContext(),
  ]);

  const canManage = role === 'admin' || role === 'editor';

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-2">API Keys</h2>
          <p className="text-muted-foreground">
            Configure API keys for LLM providers (Anthropic, OpenAI, Google, Perplexity)
          </p>
          {!canManage && (
            <p className="text-sm text-orange-600 dark:text-orange-400 mt-2">
              Only administrators and editors can manage API keys
            </p>
          )}
        </div>

        {error ? (
          <div className="text-center py-8 text-red-600">
            <p>Error loading API keys: {error}</p>
          </div>
        ) : (
          <ApiKeyManager apiKeys={apiKeys || []} canManage={canManage} />
        )}
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-3">How API Keys Are Used</h3>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            • API keys are used to authenticate requests to LLM providers when running queries
          </p>
          <p>
            • Keys are encrypted at rest using AES-256-GCM encryption
          </p>
          <p>
            • Each organization has its own set of encrypted keys
          </p>
          <p>
            • Keys are only decrypted when needed to make API calls
          </p>
          <p>
            • You can update or delete keys at any time
          </p>
        </div>
      </Card>
    </div>
  );
}
