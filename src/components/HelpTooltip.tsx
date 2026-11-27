import React, { useEffect, useId, useRef, useState } from 'react';
import { Popover } from 'react-tiny-popover';
import { getMessage } from '../tools/i18n';

interface Props {
  label: string;
  text: string;
}

export default function HelpTooltip({ label, text }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const overTrigger = useRef(false);
  const overContent = useRef(false);
  const focused = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setOpen(true);
  };
  const scheduleClose = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      if (!overTrigger.current && !overContent.current && !focused.current) setOpen(false);
    }, 150);
  };

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  useEffect(() => {
    if (!open) {
      overContent.current = false;
      return;
    }
    const dismiss = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !trigger.current?.contains(event.target) &&
        !content.current?.contains(event.target)
      )
        setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);

  return (
    <Popover
      isOpen={open}
      positions={['bottom', 'top', 'left', 'right']}
      align="end"
      padding={4}
      boundaryInset={8}
      containerStyle={{ zIndex: '3000' }}
      content={
        <div
          ref={content}
          id={id}
          role="tooltip"
          className="help-popover"
          onMouseEnter={() => {
            overContent.current = true;
            show();
          }}
          onMouseLeave={() => {
            overContent.current = false;
            scheduleClose();
          }}
        >
          {text}
        </div>
      }
    >
      <button
        ref={trigger}
        type="button"
        className="help-trigger"
        aria-label={getMessage('settingsHelpFor', label)}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onMouseEnter={() => {
          overTrigger.current = true;
          show();
        }}
        onMouseLeave={() => {
          overTrigger.current = false;
          scheduleClose();
        }}
        onFocus={() => {
          focused.current = true;
          show();
        }}
        onBlur={() => {
          focused.current = false;
          scheduleClose();
        }}
        onClick={show}
      >
        ?
      </button>
    </Popover>
  );
}
