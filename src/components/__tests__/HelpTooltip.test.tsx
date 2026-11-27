import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HelpTooltip from '../HelpTooltip';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('HelpTooltip', () => {
  it('opens on hover and stays open while the pointer moves onto the explanation', async () => {
    render(<HelpTooltip label="Port" text="Port explanation" />);
    const button = screen.getByRole('button');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    fireEvent.mouseEnter(button);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Port explanation');
    fireEvent.mouseLeave(button);
    fireEvent.mouseEnter(screen.getByRole('tooltip'));
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByRole('tooltip'));
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens on focus or click and can be dismissed with Escape or an outside click', () => {
    render(<HelpTooltip label="Port" text="Port explanation" />);
    const button = screen.getByRole('button');
    fireEvent.focus(button);
    expect(button).toHaveAccessibleDescription('Port explanation');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('closes after a later hover when Escape dismissed it under the pointer', async () => {
    render(<HelpTooltip label="Port" text="Port explanation" />);
    const button = screen.getByRole('button');
    fireEvent.mouseEnter(button);
    fireEvent.mouseLeave(button);
    fireEvent.mouseEnter(screen.getByRole('tooltip'));
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.mouseEnter(button);
    fireEvent.mouseLeave(button);
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
