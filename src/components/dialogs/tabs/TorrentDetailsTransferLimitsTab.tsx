import React, { useEffect, useId, useState } from 'react';
import type { TorrentTransferLimits } from '../../../types/transmission';
import { MAX_TORRENT_SPEED_LIMIT } from '../../../types/transmission';
import { getMessage } from '../../../tools/i18n';

type Draft = Omit<TorrentTransferLimits, 'downloadLimit' | 'uploadLimit' | 'peerLimit'> & {
  downloadLimit: string;
  uploadLimit: string;
  peerLimit: string;
};

function toDraft(limits: TorrentTransferLimits): Draft {
  return {
    ...limits,
    downloadLimit: String(limits.downloadLimit),
    uploadLimit: String(limits.uploadLimit),
    peerLimit: String(limits.peerLimit),
  };
}

interface Props {
  limits?: TorrentTransferLimits;
  unavailableReason?: string;
  onSave: (limits: TorrentTransferLimits) => Promise<TorrentTransferLimits>;
  onRetry: () => void;
}

const TorrentDetailsTransferLimitsTab = ({ limits, unavailableReason, onSave, onRetry }: Props) => {
  const id = useId();
  const [draft, setDraft] = useState<Draft | null>(() => (limits ? toDraft(limits) : null));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<'saved' | 'error' | null>(null);

  useEffect(() => {
    if (limits && !dirty && !saving) setDraft(toDraft(limits));
  }, [limits, dirty, saving]);

  const update = (patch: Partial<Draft>) => {
    setDraft((current) => (current ? { ...current, ...patch } : current));
    setDirty(true);
    setStatus(null);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (unavailableReason || !limits || !draft || saving || !event.currentTarget.reportValidity())
      return;
    const values: TorrentTransferLimits = {
      ...draft,
      downloadLimit: Number(draft.downloadLimit),
      uploadLimit: Number(draft.uploadLimit),
      peerLimit: Number(draft.peerLimit),
    };
    if (
      !Number.isSafeInteger(values.downloadLimit) ||
      !Number.isSafeInteger(values.uploadLimit) ||
      !Number.isSafeInteger(values.peerLimit)
    ) {
      setStatus('error');
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      const saved = await onSave(values);
      setDraft(toDraft(saved));
      setDirty(false);
      setStatus('saved');
    } catch {
      setStatus('error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="transfer-limits-form" onSubmit={submit}>
      {(unavailableReason || !limits || !draft) && (
        <div className="dialog-error-inline" role="alert">
          <span id={`${id}-unavailable`}>
            {unavailableReason || getMessage('torrentLimitsUnavailable')}
          </span>{' '}
          <button type="button" onClick={onRetry}>
            {getMessage('errorRetry')}
          </button>
        </div>
      )}
      <p id={`${id}-hint`}>{getMessage('torrentLimitsHint')}</p>
      <fieldset
        disabled={saving || Boolean(unavailableReason) || !limits || !draft}
        aria-describedby={unavailableReason || !limits || !draft ? `${id}-unavailable` : undefined}
      >
        <legend>{getMessage('torrentLimitsTab')}</legend>
        <div className="transfer-limit-toggle">
          <input
            id={`${id}-download-enabled`}
            name="downloadLimited"
            type="checkbox"
            checked={draft?.downloadLimited ?? false}
            onChange={(event) => update({ downloadLimited: event.target.checked })}
          />
          <label htmlFor={`${id}-download-enabled`}>
            {getMessage('torrentLimitsDownloadEnabled')}
          </label>
        </div>
        <div className="transfer-limit-field">
          <label htmlFor={`${id}-download`}>{getMessage('DT_DOWNLOAD_LIMIT')} (kB/s)</label>
          <input
            id={`${id}-download`}
            name="downloadLimit"
            type="number"
            min="0"
            max={MAX_TORRENT_SPEED_LIMIT}
            step="1"
            required
            aria-describedby={`${id}-hint`}
            value={draft?.downloadLimit ?? ''}
            onChange={(event) => update({ downloadLimit: event.target.value })}
          />
        </div>
        <div className="transfer-limit-toggle">
          <input
            id={`${id}-upload-enabled`}
            name="uploadLimited"
            type="checkbox"
            checked={draft?.uploadLimited ?? false}
            onChange={(event) => update({ uploadLimited: event.target.checked })}
          />
          <label htmlFor={`${id}-upload-enabled`}>{getMessage('torrentLimitsUploadEnabled')}</label>
        </div>
        <div className="transfer-limit-field">
          <label htmlFor={`${id}-upload`}>{getMessage('DT_UPLOAD_LIMIT')} (kB/s)</label>
          <input
            id={`${id}-upload`}
            name="uploadLimit"
            type="number"
            min="0"
            max={MAX_TORRENT_SPEED_LIMIT}
            step="1"
            required
            aria-describedby={`${id}-hint`}
            value={draft?.uploadLimit ?? ''}
            onChange={(event) => update({ uploadLimit: event.target.value })}
          />
        </div>
        <div className="transfer-limit-toggle">
          <input
            id={`${id}-session`}
            name="honorsSessionLimits"
            type="checkbox"
            checked={draft?.honorsSessionLimits ?? false}
            onChange={(event) => update({ honorsSessionLimits: event.target.checked })}
          />
          <label htmlFor={`${id}-session`}>{getMessage('torrentLimitsHonorSession')}</label>
        </div>
        <div className="transfer-limit-field">
          <label htmlFor={`${id}-peers`}>{getMessage('torrentLimitsPeers')}</label>
          <input
            id={`${id}-peers`}
            name="peerLimit"
            type="number"
            min="0"
            max="65535"
            step="1"
            required
            aria-describedby={`${id}-hint`}
            value={draft?.peerLimit ?? ''}
            onChange={(event) => update({ peerLimit: event.target.value })}
          />
        </div>
        <div className="torrent-details-buttons">
          <button type="submit">{getMessage('torrentLimitsSave')}</button>
        </div>
      </fieldset>
      {!unavailableReason && limits && status === 'saved' && (
        <p role="status">{getMessage('torrentLimitsSaved')}</p>
      )}
      {status === 'error' && <p role="alert">{getMessage('torrentLimitsSaveFailed')}</p>}
    </form>
  );
};

export default TorrentDetailsTransferLimitsTab;
