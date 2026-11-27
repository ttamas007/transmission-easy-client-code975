import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import useRootStore from '../../../hooks/useRootStore';
import TorrentDetailsDialog from '../TorrentDetailsDialog';

vi.mock('../../../hooks/useRootStore', () => ({ default: vi.fn() }));
vi.mock('../../../hooks/useDialogClose', () => ({ useDialogClose: () => vi.fn() }));
vi.mock('../../../hooks/useResizableColumns', () => ({
  useResizableColumns: () => ({ widths: {}, getResizeProps: vi.fn() }),
}));
vi.mock('../Dialog', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('../tabs/TorrentDetailsInfoTab', () => ({
  default: ({ details }: { details: { downloadLimit: number } | null }) => (
    <span>Snapshot: {details?.downloadLimit}</span>
  ),
}));
vi.mock('../tabs/TorrentDetailsSeedLimitsTab', () => ({ default: () => null }));
vi.mock('../tabs/TorrentDetailsTrackersTab', () => ({
  default: ({
    trackerListText,
    onTrackerListChange,
    onApplyTrackers,
  }: {
    trackerListText: string;
    onTrackerListChange: (value: string) => void;
    onApplyTrackers: () => void;
  }) => (
    <>
      <input
        aria-label="tracker draft"
        value={trackerListText}
        onChange={(event) => onTrackerListChange(event.target.value)}
      />
      <button onClick={onApplyTrackers}>Apply tracker</button>
    </>
  ),
}));

afterEach(cleanup);

describe('TorrentDetailsDialog transfer limits', () => {
  it('retains drafts across tabs and ignores a details request older than the verified save', async () => {
    const limits = {
      downloadLimit: 20,
      downloadLimited: false,
      uploadLimit: 40,
      uploadLimited: true,
      honorsSessionLimits: true,
      peerLimit: 60,
    };
    const details = {
      trackerList: 'original',
      seedRatioMode: 0,
      seedRatioLimit: 0,
      seedIdleMode: 0,
      seedIdleLimit: 0,
      ...limits,
      transferLimits: limits,
    };
    let resolveOld!: (value: typeof details) => void;
    const oldRequest = new Promise<typeof details>((resolve) => {
      resolveOld = resolve;
    });
    const client = {
      settings: { rpcVersion: 18, features: { trackerList: true, extendedFileInfo: true } },
      getPeers: vi.fn().mockResolvedValue([]),
      getTorrentDetails: vi.fn().mockResolvedValueOnce(details).mockReturnValueOnce(oldRequest),
      setTrackerList: vi.fn().mockResolvedValue(undefined),
      setTorrentTransferLimits: vi.fn().mockImplementation(async (_id, value) => value),
    };
    vi.mocked(useRootStore).mockReturnValue({
      client,
      config: { detailPeerWidths: {}, detailTrackerWidths: {} },
    } as never);
    render(
      <TorrentDetailsDialog
        dialogStore={{ torrent: { id: 1, name: 'test' } as never, close: vi.fn() }}
      />
    );
    await screen.findByText('Snapshot: 20');
    fireEvent.click(screen.getByText('DT_TAB_TRACKERS'));
    fireEvent.change(screen.getByLabelText('tracker draft'), { target: { value: 'edited' } });
    fireEvent.click(screen.getByText('Apply tracker'));
    await waitFor(() => expect(client.getTorrentDetails).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByText('torrentLimitsTab', { selector: 'button' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: /DT_DOWNLOAD_LIMIT/ }), {
      target: { value: '50' },
    });
    fireEvent.click(screen.getByText('DT_TAB_TRACKERS'));
    expect(screen.getByLabelText('tracker draft')).toHaveValue('edited');
    fireEvent.click(screen.getByText('torrentLimitsTab', { selector: 'button' }));
    expect(screen.getByRole('spinbutton', { name: /DT_DOWNLOAD_LIMIT/ })).toHaveValue(50);
    fireEvent.click(screen.getByRole('button', { name: 'torrentLimitsSave' }));
    await screen.findByRole('status');
    await act(async () => resolveOld(details));
    fireEvent.click(screen.getByText('DT_TAB_INFO'));
    await waitFor(() => expect(screen.getByText('Snapshot: 50')).toBeInTheDocument());
  });
});
