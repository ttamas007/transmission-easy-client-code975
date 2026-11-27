import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import useRootStore from '../../../hooks/useRootStore';
import PutUrlDialog from '../PutUrlDialog';

vi.mock('../../../hooks/useRootStore', () => ({ default: vi.fn() }));
vi.mock('../Dialog', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../../../hooks/useDialogClose', () => ({ useDialogClose: () => vi.fn() }));

afterEach(cleanup);

function setup(rpcVersion: number, sendFiles = vi.fn().mockResolvedValue(undefined)) {
  const close = vi.fn();
  vi.mocked(useRootStore).mockReturnValue({
    config: { folders: [{ name: 'Media', path: '/media' }] },
    client: { settings: { rpcVersion }, sendFiles },
  } as never);
  render(<PutUrlDialog dialogStore={{ close }} />);
  fireEvent.change(screen.getByLabelText('Paste_a_torrent_URL'), {
    target: { value: 'magnet:?xt=urn:btih:ABC' },
  });
  return { close, sendFiles };
}

describe('PutUrlDialog add options', () => {
  it('sends the chosen directory, start mode, priority and labels', async () => {
    const { close, sendFiles } = setup(17);
    fireEvent.change(screen.getByLabelText('path'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('addStartMode'), { target: { value: 'paused' } });
    fireEvent.change(screen.getByLabelText('addPriority'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('addLabels'), { target: { value: ' films, archive ' } });
    fireEvent.click(screen.getByRole('button', { name: 'DLG_BTN_OK' }));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(sendFiles).toHaveBeenCalledWith(['magnet:?xt=urn:btih:ABC'], '/media', {
      paused: true,
      bandwidthPriority: 1,
      labels: ['films', 'archive'],
    });
  });

  it.each([0, 15, 16])(
    'disables add-time labels for RPC %s without changing defaults',
    async (rpc) => {
      const { sendFiles, close } = setup(rpc);
      expect(screen.getByLabelText('addLabels')).toBeDisabled();
      expect(screen.getByText(rpc ? 'rpcFeatureUpgrade' : 'rpcCompatibilityUnknown')).toBeVisible();
      fireEvent.click(screen.getByRole('button', { name: 'DLG_BTN_OK' }));
      await waitFor(() => expect(close).toHaveBeenCalledOnce());
      expect(sendFiles).toHaveBeenCalledWith(['magnet:?xt=urn:btih:ABC'], undefined, {});
    }
  );

  it('keeps the form open and warns to check the list if adding fails', async () => {
    const { close } = setup(17, vi.fn().mockRejectedValue(new Error('Connection lost')));
    fireEvent.click(screen.getByRole('button', { name: 'DLG_BTN_OK' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('addResultUncertain');
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Paste_a_torrent_URL')).toHaveValue('magnet:?xt=urn:btih:ABC');
  });

  it('does not silently drop a label draft if compatibility becomes unknown', async () => {
    const sendFiles = vi.fn().mockResolvedValue(undefined);
    const close = vi.fn();
    vi.mocked(useRootStore).mockReturnValue({
      config: { folders: [] },
      client: { settings: { rpcVersion: 17 }, sendFiles },
    } as never);
    const dialogStore = { close };
    const { rerender } = render(<PutUrlDialog dialogStore={dialogStore} />);
    fireEvent.change(screen.getByLabelText('Paste_a_torrent_URL'), {
      target: { value: 'magnet:?xt=urn:btih:ABC' },
    });
    fireEvent.change(screen.getByLabelText('addLabels'), { target: { value: 'films' } });
    vi.mocked(useRootStore).mockReturnValue({
      config: { folders: [] },
      client: { settings: { rpcVersion: 0 }, sendFiles },
    } as never);
    rerender(<PutUrlDialog dialogStore={{ close }} />);
    fireEvent.click(screen.getByRole('button', { name: 'DLG_BTN_OK' }));
    expect(screen.getByRole('alert')).toHaveTextContent('rpcCompatibilityUnknown');
    expect(sendFiles).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'addClearLabels' }));
    fireEvent.click(screen.getByRole('button', { name: 'DLG_BTN_OK' }));
    expect(sendFiles).toHaveBeenCalledWith(['magnet:?xt=urn:btih:ABC'], undefined, {});
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
  });
});
