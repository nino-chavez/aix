import { getApiKeys } from '@/app/actions/api-keys';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { ApiKeyManager } from '@/components/settings/ApiKeyManager';
// import { Card } from '@/components/ui/card';

export const metadata = {
  title: 'API Keys | AIQ',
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
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-2 text-white">API Keys</h2>
          <p className="text-white/70">
            Configure API keys for LLM providers (Anthropic, OpenAI, Google, Perplexity)
          </p>
          {!canManage && (
            <p className="text-sm text-orange-400 mt-2">
              Only administrators and editors can manage API keys
            </p>
          )}
        </div>

        {error ? (
          <div className="text-center py-8 text-red-400">
            <p>Error loading API keys: {error}</p>
          </div>
        ) : (
          <ApiKeyManager apiKeys={apiKeys || []} canManage={canManage} />
        )}
      </div>

      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm p-6">
        <h3 className="text-lg font-semibold mb-3 text-white">How API Keys Are Used</h3>
        <div className="space-y-2 text-sm text-white/70">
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
      </div>
    </div>
  );
}
