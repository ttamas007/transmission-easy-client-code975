import { afterEach, describe, expect, it, vi } from 'vitest';
import TransmissionClient from '../TransmissionClient';
import type { NormalizedSettings } from '../SettingsService';
import { getRpcFeatures } from '../../tools/rpcCompat';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function success(arguments_: Record<string, unknown>) {
  return { ok: true, json: async () => ({ result: 'success', arguments: arguments_ }) };
}

describe('compatibility after a daemon restart', () => {
  it('uses the upgraded server version rather than extension configuration for capabilities', async () => {
    let settings: NormalizedSettings | undefined;
    const clientStore = {
      setSettings: vi.fn((value: NormalizedSettings) => {
        settings = value;
      }),
      invalidateRpcVersion: vi.fn(),
    };
    const bg = {
      bgStore: {
        config: {
          url: 'http://localhost:9091/transmission/rpc',
          authenticationRequired: false,
          login: '',
          password: '',
          showDownloadCompleteNotifications: false,
          needsTrackerStats: false,
          seedTimeLimits: [],
        },
        client: clientStore,
      },
      daemon: { isActive: true, start: vi.fn() },
    };
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(success({ 'rpc-version': 16, version: '3.0.0' }))
        .mockResolvedValueOnce(success({}))
        .mockResolvedValueOnce(success({ 'rpc-version': 18, version: '4.1.0' }))
        .mockResolvedValueOnce(success({}))
    );
    const client = new TransmissionClient(bg as never);
    await client.updateSettings();
    expect(settings?.rpcVersion).toBe(16);
    expect(getRpcFeatures(settings?.rpcVersion ?? 0).sequentialDownload).toBe(false);
    await client.updateSettings();
    expect(settings?.version).toBe('4.1.0');
    expect(getRpcFeatures(settings?.rpcVersion ?? 0).sequentialDownload).toBe(true);
  });

  it('refreshes the version before rejecting a stale action on a downgraded server', async () => {
    let settings: NormalizedSettings | undefined;
    const clientStore = {
      setSettings: vi.fn((value: NormalizedSettings) => {
        settings = value;
      }),
      invalidateRpcVersion: vi.fn(() => {
        settings = undefined;
      }),
    };
    const bg = {
      bgStore: {
        config: {
          url: 'http://localhost:9091/transmission/rpc',
          authenticationRequired: false,
          login: '',
          password: '',
          showDownloadCompleteNotifications: false,
          needsTrackerStats: false,
          seedTimeLimits: [],
        },
        client: clientStore,
      },
      daemon: { isActive: true, start: vi.fn() },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(success({ 'rpc-version': 18, version: '4.1.0' }))
      .mockResolvedValueOnce(success({}))
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        statusText: 'Conflict',
        headers: { get: () => 'new-session-token' },
      })
      .mockResolvedValueOnce(success({ 'rpc-version': 16, version: '3.0.0' }));
    vi.stubGlobal('fetch', fetchMock);
    const client = new TransmissionClient(bg as never);
    await client.updateSettings();
    expect(settings?.rpcVersion).toBe(18);
    await expect(client.setSequentialDownload([1], true)).rejects.toMatchObject({
      code: 'RPC_VERSION_CHANGED',
    });
    expect(settings?.rpcVersion).toBe(16);
    expect(clientStore.invalidateRpcVersion).toHaveBeenCalled();
    expect(fetchMock.mock.calls.map((call) => JSON.parse(call[1].body).method)).toEqual([
      'session-get',
      'session-stats',
      'torrent-set',
      'session-get',
    ]);
    await expect(client.setSequentialDownload([1], true)).rejects.toMatchObject({
      code: 'UNSUPPORTED_RPC_VERSION',
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
