'use client';

import { useState, useEffect } from 'react';
import {
  getSearchConsoleConfig,
  disconnectSearchConsole,
  updatePropertyUrl,
  getAvailableProperties,
  testSearchConsoleConnection,
} from '@/app/actions/search-console';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  CheckCircle2,
  XCircle,
  Link2,
  Unlink,
  RefreshCw,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

export function SearchConsoleSettings() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [config, setConfig] = useState<{
    id: string;
    property_url: string;
    is_active: boolean;
    last_synced_at: string | null;
    sync_error: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [propertyUrl, setPropertyUrl] = useState('');
  const [availableProperties, setAvailableProperties] = useState<
    Array<{ siteUrl: string; permissionLevel: string }>
  >([]);
  const [testing, setTesting] = useState(false);

  // Check for OAuth callback success/error
  useEffect(() => {
    const searchConsoleParam = searchParams.get('search_console');
    const errorParam = searchParams.get('error');

    if (searchConsoleParam === 'connected') {
      setSuccess('Successfully connected to Google Search Console');
      // Clean up URL
      router.replace('/dashboard/settings/search-console', { scroll: false });
      loadConfig();
    } else if (errorParam) {
      setError(decodeURIComponent(errorParam));
      router.replace('/dashboard/settings/search-console', { scroll: false });
    }
  }, [searchParams, router]);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getSearchConsoleConfig();
      if (result.success && result.config) {
        setConfig(result.config);
        setPropertyUrl(result.config.property_url);

        // Load available properties if connected
        if (result.config.is_active) {
          loadProperties();
        }
      } else if (result.error) {
        setError(result.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load configuration');
    } finally {
      setLoading(false);
    }
  };

  const loadProperties = async () => {
    try {
      const result = await getAvailableProperties();
      if (result.success && result.properties) {
        setAvailableProperties(result.properties);
      }
    } catch (err) {
      console.error('Failed to load properties:', err);
    }
  };

  const handleConnect = () => {
    setConnecting(true);
    // Redirect to OAuth initiation endpoint
    window.location.href = '/api/search-console/oauth';
  };

  const handleDisconnect = async () => {
    if (!confirm('Disconnect Google Search Console? This will remove all stored credentials.')) {
      return;
    }

    setLoading(true);
    setError(null);
    const result = await disconnectSearchConsole();
    setLoading(false);

    if (result.success) {
      setConfig(null);
      setPropertyUrl('');
      setAvailableProperties([]);
      setSuccess('Disconnected from Google Search Console');
      setTimeout(() => setSuccess(null), 3000);
    } else {
      setError(result.error || 'Failed to disconnect');
    }
  };

  const handleUpdateProperty = async () => {
    if (!propertyUrl.trim()) {
      setError('Property URL is required');
      return;
    }

    setLoading(true);
    setError(null);
    const result = await updatePropertyUrl(propertyUrl);
    setLoading(false);

    if (result.success) {
      setSuccess('Property URL updated');
      setTimeout(() => setSuccess(false), 3000);
      loadConfig();
    } else {
      setError(result.error || 'Failed to update property URL');
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setError(null);
    const result = await testSearchConsoleConnection();
    setTesting(false);

    if (result.success) {
      setSuccess(`Connection successful! Found property: ${result.propertyName}`);
      setTimeout(() => setSuccess(null), 5000);
    } else {
      setError(result.error || 'Connection test failed');
    }
  };

  if (loading && !config) {
    return (
      <div className="text-center py-8 text-white/70">
        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
        <p>Loading Search Console configuration...</p>
      </div>
    );
  }

  const isConnected = config?.is_active;

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <Card className="bg-white/[0.03] border border-white/10 backdrop-blur-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {isConnected ? (
              <CheckCircle2 className="h-6 w-6 text-green-400" />
            ) : (
              <XCircle className="h-6 w-6 text-gray-400" />
            )}
            <div>
              <h3 className="text-lg font-semibold text-white">
                Google Search Console
              </h3>
              <p className="text-sm text-white/70">
                {isConnected
                  ? 'Connected and ready to fetch search query data'
                  : 'Not connected'}
              </p>
            </div>
          </div>
          {isConnected ? (
            <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/30">
              Connected
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-gray-500/20 text-gray-400 border-gray-500/30">
              Not Connected
            </Badge>
          )}
        </div>

        {/* Alerts */}
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-4 bg-green-500/20 border-green-500/30">
            <CheckCircle2 className="h-4 w-4 text-green-400" />
            <AlertDescription className="text-green-400">{success}</AlertDescription>
          </Alert>
        )}

        {/* Connection Status */}
        {isConnected && config && (
          <div className="space-y-4 mb-4">
            {config.property_url && (
              <div>
                <Label className="text-white/70 text-sm">Property URL</Label>
                <p className="text-white font-mono text-sm mt-1">{config.property_url}</p>
              </div>
            )}

            {config.last_synced_at && (
              <div>
                <Label className="text-white/70 text-sm">Last Synced</Label>
                <p className="text-white text-sm mt-1">
                  {new Date(config.last_synced_at).toLocaleString()}
                </p>
              </div>
            )}

            {config.sync_error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Last sync error: {config.sync_error}
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          {!isConnected ? (
            <Button
              onClick={handleConnect}
              disabled={connecting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {connecting ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4 mr-2" />
                  Connect Search Console
                </>
              )}
            </Button>
          ) : (
            <>
              <Button
                onClick={handleTestConnection}
                disabled={testing}
                variant="outline"
              >
                {testing ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Test Connection
                  </>
                )}
              </Button>
              <Button
                onClick={handleDisconnect}
                disabled={loading}
                variant="destructive"
              >
                <Unlink className="h-4 w-4 mr-2" />
                Disconnect
              </Button>
            </>
          )}
        </div>
      </Card>

      {/* Property Configuration */}
      {isConnected && (
        <Card className="bg-white/[0.03] border border-white/10 backdrop-blur-sm p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Property Configuration</h3>

          {availableProperties.length > 0 && (
            <div className="mb-4">
              <Label className="text-white/70 text-sm mb-2 block">
                Available Properties
              </Label>
              <select
                value={propertyUrl}
                onChange={(e) => setPropertyUrl(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select a property...</option>
                {availableProperties.map((prop) => (
                  <option key={prop.siteUrl} value={prop.siteUrl}>
                    {prop.siteUrl} ({prop.permissionLevel})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label htmlFor="property-url" className="text-white/70 text-sm">
                Property URL
              </Label>
              <Input
                id="property-url"
                type="text"
                value={propertyUrl}
                onChange={(e) => setPropertyUrl(e.target.value)}
                placeholder="sc-domain:example.com or https://example.com"
                className="bg-white/5 border-white/10 text-white mt-1"
              />
              <p className="text-xs text-white/50 mt-1">
                Enter your Search Console property URL (e.g., sc-domain:example.com)
              </p>
            </div>

            <Button
              onClick={handleUpdateProperty}
              disabled={loading || !propertyUrl.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Update Property URL
            </Button>
          </div>
        </Card>
      )}

      {/* Help Section */}
      <Card className="bg-white/[0.03] border border-white/10 backdrop-blur-sm p-6">
        <h3 className="text-lg font-semibold text-white mb-3">About Search Console Integration</h3>
        <div className="space-y-2 text-sm text-white/70">
          <p>
            • Connect your Google Search Console account to fetch real search query data
          </p>
          <p>
            • OAuth tokens are encrypted and stored securely
          </p>
          <p>
            • You can view queries, clicks, impressions, CTR, and position data
          </p>
          <p>
            • Data is fetched from the Search Console API and cached in your organization
          </p>
          <p>
            • Only administrators can connect or disconnect Search Console
          </p>
        </div>
        <div className="mt-4">
          <a
            href="https://search.google.com/search-console"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1"
          >
            Open Google Search Console
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </Card>
    </div>
  );
}

