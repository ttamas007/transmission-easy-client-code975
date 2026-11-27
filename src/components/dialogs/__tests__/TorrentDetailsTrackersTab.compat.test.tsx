import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import TorrentDetailsTrackersTab from '../tabs/TorrentDetailsTrackersTab';

afterEach(cleanup);

describe('tracker editing compatibility', () => {
  it('keeps the editor visible but disabled with an explanation on an old server', () => {
    render(
      <TorrentDetailsTrackersTab
        details={{ trackerStats: [] } as never}
        detailsLoading={false}
        trackerListText=""
        onTrackerListChange={vi.fn()}
        onApplyTrackers={vi.fn()}
        trackerSaving={false}
        trackerWidths={{}}
        getTrackerResizeProps={vi.fn()}
        canEditTrackers={false}
        unavailableReason="Requires Transmission 4.0"
      />
    );
    expect(screen.getByRole('textbox', { name: 'DT_TRACKER_LIST' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'DT_TRACKER_LIST' })).toHaveAccessibleDescription(
      'DT_TRACKER_LIST_HELP Requires Transmission 4.0'
    );
    expect(screen.getByRole('button', { name: 'DT_APPLY' })).toBeDisabled();
  });
});
