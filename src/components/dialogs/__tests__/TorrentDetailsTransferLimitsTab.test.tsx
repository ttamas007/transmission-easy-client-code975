import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import TorrentDetailsTransferLimitsTab from '../tabs/TorrentDetailsTransferLimitsTab';

const limits = {
  downloadLimit: 20,
  downloadLimited: false,
  uploadLimit: 40,
  uploadLimited: true,
  honorsSessionLimits: true,
  peerLimit: 60,
};

afterEach(cleanup);

describe('TorrentDetailsTransferLimitsTab', () => {
  it('refuses editing when the server did not supply the limits', () => {
    const retry = vi.fn();
    render(<TorrentDetailsTransferLimitsTab onSave={vi.fn()} onRetry={retry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('torrentLimitsUnavailable');
    expect(screen.getByRole('button', { name: 'torrentLimitsSave' })).toBeDisabled();
    expect(screen.getByRole('spinbutton', { name: 'torrentLimitsPeers' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'errorRetry' }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('disables known values when server compatibility cannot be verified', () => {
    const onSave = vi.fn();
    const { rerender } = render(
      <TorrentDetailsTransferLimitsTab
        limits={limits}
        unavailableReason="Connection unknown"
        onSave={onSave}
        onRetry={vi.fn()}
      />
    );
    const peers = screen.getByRole('spinbutton', { name: 'torrentLimitsPeers' });
    expect(peers).toHaveValue(60);
    expect(peers).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Connection unknown');
    const form = peers.closest('form');
    if (!form) throw new Error('Expected a form');
    fireEvent.submit(form);
    expect(onSave).not.toHaveBeenCalled();
    rerender(<TorrentDetailsTransferLimitsTab limits={limits} onSave={onSave} onRetry={vi.fn()} />);
    expect(peers).toBeEnabled();
  });

  it('preserves an unsaved draft while compatibility becomes unknown and recovers', () => {
    const onSave = vi.fn().mockResolvedValue(limits);
    const onRetry = vi.fn();
    const { rerender } = render(
      <TorrentDetailsTransferLimitsTab limits={limits} onSave={onSave} onRetry={onRetry} />
    );
    const peers = screen.getByRole('spinbutton', { name: 'torrentLimitsPeers' });
    fireEvent.change(peers, { target: { value: '42' } });
    rerender(
      <TorrentDetailsTransferLimitsTab
        limits={limits}
        unavailableReason="Connection unknown"
        onSave={onSave}
        onRetry={onRetry}
      />
    );
    expect(peers).toBeDisabled();
    expect(peers).toHaveValue(42);
    fireEvent.click(screen.getByRole('button', { name: 'errorRetry' }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
    rerender(<TorrentDetailsTransferLimitsTab limits={limits} onSave={onSave} onRetry={onRetry} />);
    expect(peers).toBeEnabled();
    expect(peers).toHaveValue(42);
  });

  it('preserves disabled limit values and reports success only after confirmation', async () => {
    let confirm!: (value: typeof limits) => void;
    const onSave = vi.fn(
      () =>
        new Promise<typeof limits>((resolve) => {
          confirm = resolve;
        })
    );
    render(<TorrentDetailsTransferLimitsTab limits={limits} onSave={onSave} onRetry={vi.fn()} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'torrentLimitsUploadEnabled' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'torrentLimitsPeers' }), {
      target: { value: '70' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'torrentLimitsSave' }));
    expect(onSave).toHaveBeenCalledWith({ ...limits, uploadLimited: false, peerLimit: 70 });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    confirm({ ...limits, uploadLimited: false, peerLimit: 70 });
    expect(await screen.findByRole('status')).toHaveTextContent('torrentLimitsSaved');
  });

  it.each(['', '-1', '1.5', '65536'])('does not submit invalid peer value %s', (value) => {
    const onSave = vi.fn();
    render(<TorrentDetailsTransferLimitsTab limits={limits} onSave={onSave} onRetry={vi.fn()} />);
    const input = screen.getByRole('spinbutton', { name: 'torrentLimitsPeers' });
    fireEvent.change(input, { target: { value } });
    const form = input.closest('form');
    if (!form) throw new Error('Expected a form');
    fireEvent.submit(form);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('keeps unsaved edits when fresh details arrive and reports a failed save', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('readback failed'));
    const { rerender } = render(
      <TorrentDetailsTransferLimitsTab limits={limits} onSave={onSave} onRetry={vi.fn()} />
    );
    const input = screen.getByRole('spinbutton', { name: 'torrentLimitsPeers' });
    fireEvent.change(input, { target: { value: '70' } });
    rerender(
      <TorrentDetailsTransferLimitsTab
        limits={{ ...limits, peerLimit: 99 }}
        onSave={onSave}
        onRetry={vi.fn()}
      />
    );
    expect(input).toHaveValue(70);
    fireEvent.click(screen.getByRole('button', { name: 'torrentLimitsSave' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('torrentLimitsSaveFailed');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(input).toHaveValue(70);
  });
});
