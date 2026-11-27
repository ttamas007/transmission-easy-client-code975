import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TransmissionVersionStatus from '../TransmissionVersionStatus';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function release(tag = '4.1.4') {
  return { ok: true, json: async () => ({ tag_name: tag, prerelease: false, draft: false }) };
}

describe('Transmission release check', () => {
  it.each([
    ['4.0.6 (abc)', 'transmissionVersionOlder'],
    ['4.1.4 (abc)', 'transmissionVersionCurrent'],
    ['4.1.10 (abc)', 'transmissionVersionNewer'],
    ['3.00 (abc)', 'transmissionVersionOlder'],
    ['4.1.4-beta.1', 'transmissionVersionUnknown'],
    [undefined, 'transmissionVersionUnknown'],
  ])('compares server version %s without guessing', async (version, expected) => {
    const fetchMock = vi.fn().mockResolvedValue(release());
    vi.stubGlobal('fetch', fetchMock);
    render(<TransmissionVersionStatus version={version} />);
    expect(await screen.findByText(expected)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.github.com/repos/transmission/transmission/releases/latest',
      expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer' })
    );
  });

  it('displays failures and retries without claiming the server is current', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 403 })
      .mockResolvedValueOnce(release());
    vi.stubGlobal('fetch', fetchMock);
    render(<TransmissionVersionStatus version="4.1.4" />);
    expect(await screen.findByText('transmissionVersionCheckFailed')).toBeInTheDocument();
    expect(screen.queryByText('transmissionVersionCurrent')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'transmissionVersionRecheck' }));
    expect(await screen.findByText('transmissionVersionCurrent')).toBeInTheDocument();
  });

  it('rejects invalid or prerelease API responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ tag_name: '4.2.0-beta.1', prerelease: true, draft: false }),
      })
    );
    render(<TransmissionVersionStatus version="4.1.4" />);
    expect(await screen.findByText('transmissionVersionCheckFailed')).toBeInTheDocument();
  });

  it('recomputes the result when the refreshed server version becomes unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(release()));
    const view = render(<TransmissionVersionStatus version="4.1.4" />);
    expect(await screen.findByText('transmissionVersionCurrent')).toBeInTheDocument();
    view.rerender(<TransmissionVersionStatus version={undefined} />);
    await waitFor(() => expect(screen.getByText('transmissionVersionUnknown')).toBeInTheDocument());
  });
});
