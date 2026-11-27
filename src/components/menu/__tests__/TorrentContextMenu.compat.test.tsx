import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import useRootStore from '../../../hooks/useRootStore';
import TorrentContextMenu from '../TorrentContextMenu';
import { getRpcFeatures } from '../../../tools/rpcCompat';

vi.mock('../../../hooks/useRootStore', () => ({ default: vi.fn() }));
vi.mock('../../../hooks/useContextMenuSelection', () => ({
  useContextMenuSelection: () => vi.fn(),
}));

afterEach(cleanup);

describe('version-dependent context menu actions', () => {
  it('shows unsupported actions with their reason and prevents activation', async () => {
    const setSequentialDownload = vi.fn();
    const createDialog = vi.fn();
    vi.mocked(useRootStore).mockReturnValue({
      torrentList: { selectedIds: [1] },
      client: {
        torrents: new Map([
          [1, { name: 'torrent', labelsStr: '', actions: [], sequentialDownload: false }],
        ]),
        settings: { rpcVersion: 15, features: getRpcFeatures(15) },
        setSequentialDownload,
      },
      createDialog,
    } as never);
    render(
      <TorrentContextMenu torrentId={1}>
        <button>target</button>
      </TorrentContextMenu>
    );
    fireEvent.contextMenu(screen.getByText('target'), { button: 2, clientX: 10, clientY: 10 });
    const extra = await screen.findByText('extra');
    fireEvent.pointerMove(extra, { pointerType: 'mouse' });
    const sequential = await screen.findByRole('menuitem', { name: /sequentialDownload/ });
    const labels = screen.getByRole('menuitem', { name: /OV_COL_LABEL/ });
    expect(sequential).toHaveAttribute('aria-disabled', 'true');
    expect(labels).toHaveAttribute('aria-disabled', 'true');
    expect(sequential).toHaveTextContent('rpcFeatureUpgrade');
    fireEvent.click(sequential);
    fireEvent.click(labels);
    expect(setSequentialDownload).not.toHaveBeenCalled();
    expect(createDialog).not.toHaveBeenCalled();
  });
});
