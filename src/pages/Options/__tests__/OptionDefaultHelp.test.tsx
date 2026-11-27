import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getOptionDefaultText, OptionDefaultHelp } from '../OptionDefaultHelp';
import { setLanguage } from '../../../tools/i18n';
import ConfigStore from '../../../stores/ConfigStore';

vi.unmock('../../../tools/i18n');

afterEach(() => {
  cleanup();
  setLanguage('hu');
});

describe('settings default help', () => {
  it('distinguishes upstream defaults by verified daemon version', () => {
    const view = render(<OptionDefaultHelp option="lpdEnabled" source="daemon" version="3.00" />);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Transmission 3.00');
    expect(screen.getByRole('tooltip')).toHaveTextContent('kikapcsolva');
    view.rerender(<OptionDefaultHelp option="lpdEnabled" source="daemon" version="4.0.6 (abc)" />);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Transmission 4.0.6');
    expect(screen.getByRole('tooltip')).toHaveTextContent('bekapcsolva');
    expect(screen.getByRole('tooltip')).toHaveTextContent('telepítés ezt felülírhatja');
  });

  it('reports unverified versions as unknown rather than guessing', () => {
    render(<OptionDefaultHelp option="peerPort" source="daemon" version="4.1.5" />);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('nem ismert');
    expect(screen.getByRole('tooltip')).not.toHaveTextContent('51413');
  });

  it('keeps existing help and distinguishes extension defaults from daemon defaults', () => {
    setLanguage('en');
    render(<OptionDefaultHelp option="useSSL" source="extension" text="Connection setting." />);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Connection setting.');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Initial extension default: off.');
  });

  it('handles version-specific, build-specific and empty script defaults', () => {
    setLanguage('en');
    expect(getOptionDefaultText('renamePartialFiles', 'daemon', '2.94')).toContain('on');
    expect(getOptionDefaultText('renamePartialFiles', 'daemon', '4.0.6')).toContain('off');
    expect(getOptionDefaultText('encryption', 'daemon', '3.00')).toContain('lightweight');
    expect(getOptionDefaultText('scriptTorrentDoneFilename', 'daemon', '4.0.6')).toContain('empty');
    expect(getOptionDefaultText('scriptTorrentAddedFilename', 'daemon', '3.00')).toContain(
      'unknown'
    );
    expect(getOptionDefaultText('peerPort', 'daemon')).toContain('unknown');
  });

  it('recognizes verified intermediate versions without extrapolating future versions', () => {
    setLanguage('en');
    expect(getOptionDefaultText('renamePartialFiles', 'daemon', '4.0.0')).toContain('off');
    expect(getOptionDefaultText('renamePartialFiles', 'daemon', '4.0.5')).toContain('off');
    expect(getOptionDefaultText('renamePartialFiles', 'daemon', '4.1.0')).toContain('on');
    expect(getOptionDefaultText('renamePartialFiles', 'daemon', '4.1.4')).toContain('on');
    expect(getOptionDefaultText('scriptTorrentAddedFilename', 'daemon', '4.1.4')).toContain(
      'empty'
    );
    expect(getOptionDefaultText('peerPort', 'daemon', '4.1.5')).toContain('unknown');
  });

  it('matches representative extension defaults from the configuration model', () => {
    const config = ConfigStore.create({});
    setLanguage('en');
    expect(getOptionDefaultText('PRS_COL_PORT', 'extension')).toContain(String(config.port));
    expect(getOptionDefaultText('path', 'extension')).toContain(config.pathname);
    expect(getOptionDefaultText('useSSL', 'extension')).toContain(config.ssl ? 'on' : 'off');
    expect(getOptionDefaultText('showFreeSpace', 'extension')).toContain(
      config.showFreeSpace ? 'on' : 'off'
    );
    expect(getOptionDefaultText('backgroundUpdateInterval', 'extension')).toContain(
      String(config.backgroundUpdateInterval)
    );
  });
});
