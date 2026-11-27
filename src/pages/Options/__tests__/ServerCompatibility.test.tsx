import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { getRpcFeatures } from '../../../tools/rpcCompat';
import ServerOptions from '../ServerOptions';

vi.mock('../TransmissionVersionStatus', () => ({ default: () => null }));

let server: Record<string, unknown>;

vi.mock('../../../hooks/useRootStore', () => ({
  default: () => ({ client: server }),
}));

afterEach(cleanup);

function renderServer(rpcVersion: number, updateSettings: () => Promise<void>) {
  server = {
    updateSettings,
    settings: {
      rpcVersion,
      features: getRpcFeatures(rpcVersion),
      altSpeedTimeDay: 0,
      blocklistSize: 0,
      blocklistUrl: '',
      incompleteDir: '',
    },
  };
  render(<ServerOptions />);
}

describe('server compatibility', () => {
  it('shows only supported features and upgrade hints after a successful refresh', async () => {
    renderServer(16, vi.fn().mockResolvedValue(undefined));
    const heading = await screen.findByText('rpcCompatibility');
    await waitFor(() =>
      expect(screen.queryByText('rpcCompatibilityChecking')).not.toBeInTheDocument()
    );
    const list = heading.nextElementSibling;
    expect(list).not.toBeNull();
    if (!list) throw new Error('Missing compatibility list');
    const rows = within(list as HTMLElement).getAllByRole('listitem');
    expect(rows).toHaveLength(6);
    expect(rows[0]).toHaveTextContent('rpcFeatureAvailable');
    expect(rows[1]).toHaveTextContent('rpcFeatureUpgrade');
    expect(rows[5]).toHaveTextContent('rpcFeatureUpgrade');
    expect(screen.getByRole('checkbox', { name: 'scriptTorrentAddedEnabled' })).toBeDisabled();
    expect(
      screen.getByRole('checkbox', { name: 'scriptTorrentDoneSeedingEnabled' })
    ).toBeDisabled();
    expect(
      screen.getByRole('checkbox', { name: 'scriptTorrentAddedEnabled' })
    ).toHaveAccessibleDescription('rpcFeatureUpgrade');
  });

  it('does not present stale compatibility results after refresh fails', async () => {
    renderServer(18, vi.fn().mockRejectedValue(new Error('offline')));
    expect((await screen.findAllByText('rpcCompatibilityUnknown')).length).toBeGreaterThan(0);
    expect(screen.queryByText('rpcFeatureAvailable')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'scriptTorrentAddedEnabled' })).toBeDisabled();
    expect(
      screen.getByRole('checkbox', { name: 'scriptTorrentAddedEnabled' })
    ).toHaveAccessibleDescription('rpcCompatibilityUnknown');
  });

  it('does not recommend an upgrade when the server version is unknown', async () => {
    renderServer(0, vi.fn().mockResolvedValue(undefined));
    expect((await screen.findAllByText('rpcCompatibilityUnknown')).length).toBeGreaterThan(0);
    expect(screen.queryByText('rpcFeatureUpgrade')).not.toBeInTheDocument();
  });

  it('enables supported controls after a successful refresh', async () => {
    renderServer(17, vi.fn().mockResolvedValue(undefined));
    await waitFor(() =>
      expect(screen.getByRole('checkbox', { name: 'scriptTorrentAddedEnabled' })).toBeEnabled()
    );
    expect(screen.getByRole('checkbox', { name: 'scriptTorrentDoneSeedingEnabled' })).toBeEnabled();
  });
});
