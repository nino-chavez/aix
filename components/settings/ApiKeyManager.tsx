'use client';

import { useState } from 'react';
import type { ApiKey, Provider } from '@/app/actions/api-keys';
import { saveApiKey, deleteApiKey } from '@/app/actions/api-keys';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Eye, EyeOff, Trash2, Plus } from 'lucide-react';

interface ApiKeyManagerProps {
  apiKeys: ApiKey[];
  canManage: boolean;
}

const providerInfo: Record<
  Provider,
  { name: string; color: string; docsUrl: string; placeholder: string }
> = {
  anthropic: {
    name: 'Anthropic (Claude)',
    color: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    placeholder: 'sk-ant-...',
  },
  openai: {
    name: 'OpenAI (GPT)',
    color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    docsUrl: 'https://platform.openai.com/api-keys',
    placeholder: 'sk-...',
  },
  google: {
    name: 'Google (Gemini)',
    color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    docsUrl: 'https://makersuite.google.com/app/apikey',
    placeholder: 'AIza...',
  },
  perplexity: {
    name: 'Perplexity',
    color: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    docsUrl: 'https://www.perplexity.ai/settings/api',
    placeholder: 'pplx-...',
  },
};

export function ApiKeyManager({ apiKeys, canManage }: ApiKeyManagerProps) {
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
  const [newKey, setNewKey] = useState('');
  const [keyName, setKeyName] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const providers: Provider[] = ['anthropic', 'openai', 'google', 'perplexity'];

  const getKeyForProvider = (provider: Provider) => {
    return apiKeys.find((k) => k.provider === provider && k.is_active);
  };

  const handleSaveKey = async (provider: Provider) => {
    if (!newKey.trim()) {
      setError('API key cannot be empty');
      return;
    }

    setError(null);
    setSuccess(false);
    setLoading(true);

    const result = await saveApiKey(provider, newKey, keyName);

    setLoading(false);

    if (result.success) {
      setSuccess(true);
      setNewKey('');
      setKeyName('');
      setEditingProvider(null);
      setTimeout(() => setSuccess(false), 3000);
    } else {
      setError(result.error || 'Failed to save API key');
    }
  };

  const handleDeleteKey = async (keyId: string, providerName: string) => {
    if (!confirm(`Delete ${providerName} API key? This action cannot be undone.`)) {
      return;
    }

    setLoading(true);
    const result = await deleteApiKey(keyId);
    setLoading(false);

    if (!result.success) {
      setError(result.error || 'Failed to delete API key');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert variant="success">
          <AlertDescription>API key saved successfully!</AlertDescription>
        </Alert>
      )}

      {providers.map((provider) => {
        const existingKey = getKeyForProvider(provider);
        const info = providerInfo[provider];
        const isEditing = editingProvider === provider;

        return (
          <Card key={provider} className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <Badge className={info.color}>{info.name}</Badge>
                {existingKey && (
                  <span className="text-xs text-muted-foreground">
                    Added {formatDate(existingKey.created_at)}
                  </span>
                )}
              </div>
              {canManage && (
                <div className="flex gap-2">
                  {existingKey && !isEditing ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingProvider(provider);
                          setError(null);
                        }}
                        disabled={loading}
                      >
                        Update
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteKey(existingKey.id, info.name)}
                        disabled={loading}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  ) : !isEditing ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingProvider(provider);
                        setError(null);
                      }}
                      disabled={loading}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Key
                    </Button>
                  ) : null}
                </div>
              )}
            </div>

            {existingKey && !isEditing ? (
              <div className="flex items-center gap-3 text-sm">
                <code className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded font-mono">
                  {existingKey.masked_key}
                </code>
                {existingKey.last_used_at && (
                  <span className="text-xs text-muted-foreground">
                    Last used {formatDate(existingKey.last_used_at)}
                  </span>
                )}
              </div>
            ) : isEditing ? (
              <div className="space-y-3 mt-3">
                <div>
                  <Label htmlFor={`key-${provider}`}>API Key *</Label>
                  <div className="flex gap-2 mt-1">
                    <div className="relative flex-1">
                      <Input
                        id={`key-${provider}`}
                        type={showKey ? 'text' : 'password'}
                        value={newKey}
                        onChange={(e) => setNewKey(e.target.value)}
                        placeholder={info.placeholder}
                        disabled={loading}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowKey(!showKey)}
                      disabled={loading}
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor={`name-${provider}`}>Key Name (Optional)</Label>
                  <Input
                    id={`name-${provider}`}
                    type="text"
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    placeholder="Production, Testing, etc."
                    disabled={loading}
                    className="mt-1"
                  />
                </div>

                <div className="text-xs text-muted-foreground">
                  <a
                    href={info.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-500 hover:text-brand-600 underline"
                  >
                    Get your {info.name} API key →
                  </a>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingProvider(null);
                      setNewKey('');
                      setKeyName('');
                      setError(null);
                    }}
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleSaveKey(provider)}
                    disabled={loading || !newKey.trim()}
                  >
                    {loading ? 'Saving...' : 'Save Key'}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No API key configured
              </p>
            )}
          </Card>
        );
      })}

      <Card className="p-4 bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800">
        <h4 className="font-medium mb-2 text-sm">🔒 Security</h4>
        <p className="text-xs text-muted-foreground">
          API keys are encrypted using AES-256-GCM and stored securely. Only administrators
          and editors can manage keys. Keys are decrypted only when needed by the system.
        </p>
      </Card>
    </div>
  );
}
