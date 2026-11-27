import React, { useEffect, useState } from 'react';
import { getMessage } from '../../tools/i18n';

const RELEASE_API = 'https://api.github.com/repos/transmission/transmission/releases/latest';
const RELEASE_PAGE = 'https://github.com/transmission/transmission/releases/latest';

type Version = [number, number, number];
type Result = { state: 'loading' } | { state: 'error' } | { state: 'ready'; latest: string };

function parseVersion(value: string): Version | undefined {
  const match = value.match(/^(\d+)\.(\d+)(?:\.(\d+))?(?:\s+\([^)]*\))?$/);
  if (!match) return undefined;
  const parts: Version = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
  return parts.every(Number.isSafeInteger) ? parts : undefined;
}

function compareVersions(left: Version, right: Version): number {
  for (let index = 0; index < left.length; index++) {
    if (left[index] !== right[index]) return left[index] < right[index] ? -1 : 1;
  }
  return 0;
}

export default function TransmissionVersionStatus({ version }: { version?: string }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>({ state: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    const timeout = setTimeout(() => controller.abort(), 10000);
    setResult({ state: 'loading' });

    async function check() {
      try {
        const response = await fetch(RELEASE_API, {
          signal: controller.signal,
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          cache: 'no-store',
        });
        if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`);
        const data: unknown = await response.json();
        if (
          typeof data !== 'object' ||
          data === null ||
          !('tag_name' in data) ||
          typeof data.tag_name !== 'string' ||
          !/^\d+\.\d+\.\d+$/.test(data.tag_name) ||
          !parseVersion(data.tag_name) ||
          !('prerelease' in data) ||
          data.prerelease !== false ||
          !('draft' in data) ||
          data.draft !== false
        ) {
          throw new Error('Invalid GitHub release response');
        }
        if (!disposed) setResult({ state: 'ready', latest: data.tag_name });
      } catch {
        if (!disposed) setResult({ state: 'error' });
      } finally {
        clearTimeout(timeout);
      }
    }

    void check();
    return () => {
      disposed = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  let message = '';
  if (result.state === 'error') {
    message = getMessage('transmissionVersionCheckFailed');
  } else if (result.state === 'ready') {
    const installed = version ? parseVersion(version) : undefined;
    const latest = parseVersion(result.latest);
    if (!installed || !latest) {
      message = getMessage('transmissionVersionUnknown', result.latest);
    } else {
      const comparison = compareVersions(installed, latest);
      message = getMessage(
        comparison < 0
          ? 'transmissionVersionOlder'
          : comparison > 0
            ? 'transmissionVersionNewer'
            : 'transmissionVersionCurrent',
        result.latest
      );
    }
  }

  return (
    <div className="transmission-version-check">
      {result.state === 'loading' && <p>{getMessage('transmissionVersionChecking')}</p>}
      <p role="status">{message}</p>
      <p>{getMessage('transmissionVersionNotice')}</p>
      <button
        type="button"
        disabled={result.state === 'loading'}
        onClick={() => setAttempt((n) => n + 1)}
      >
        {getMessage('transmissionVersionRecheck')}
      </button>{' '}
      <a href={RELEASE_PAGE} target="_blank" rel="noopener noreferrer">
        {getMessage('transmissionVersionReleasePage')}
      </a>
    </div>
  );
}
