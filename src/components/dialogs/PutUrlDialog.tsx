import { getMessage, getRpcUnavailableMessage } from '../../tools/i18n';
import React, { useCallback, useId, useRef, useState, FormEvent } from 'react';
import { observer } from 'mobx-react';
import Dialog from './Dialog';
import DirectorySelect from '../DirectorySelect';
import useRootStore from '../../hooks/useRootStore';
import showError from '../../tools/showError';
import { useDialogClose } from '../../hooks/useDialogClose';
import type { TorrentAddOptions } from '../../types/transmission';
import { effectiveRpcVersion, RPC_VERSION_4 } from '../../tools/rpcCompat';

interface Folder {
  name?: string;
  path: string;
}

interface PutUrlDialogStore {
  close: () => void;
}

interface PutUrlDialogProps {
  dialogStore: PutUrlDialogStore;
}

const PutUrlDialog = observer(({ dialogStore }: PutUrlDialogProps) => {
  const rootStore = useRootStore();
  const config = rootStore?.config;
  const client = rootStore?.client;
  const handleClose = useDialogClose(dialogStore);
  const id = useId();
  const sendingRef = useRef(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<'labels' | 'send' | null>(null);
  const [labels, setLabels] = useState('');
  const supportsLabels =
    effectiveRpcVersion(client?.settings?.rpcVersion ?? 0, client?.settings?.rpcVersionSemver) >=
    RPC_VERSION_4;
  const labelsReason = supportsLabels
    ? ''
    : getRpcUnavailableMessage(
        client?.settings?.rpcVersion,
        client?.settings?.rpcVersionSemver,
        '4.0'
      );

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (sendingRef.current) return;
      const form = e.currentTarget;

      const urlInput = form.elements.namedItem('url') as HTMLInputElement;
      const url = urlInput.value.trim();
      if (!url) {
        // Whitespace passes the `required` check (spaces count as a value), so
        // a silent return here looked like a dead OK button — clear the field
        // and let the browser's own validation bubble explain
        urlInput.value = '';
        form.reportValidity();
        return;
      }

      const urls = [url];
      const start = (form.elements.namedItem('start') as HTMLSelectElement).value;
      const priority = (form.elements.namedItem('priority') as HTMLSelectElement).value;
      const torrentLabels = labels
        .split(',')
        .map((label) => label.trim())
        .filter(Boolean);
      if (torrentLabels.length && !supportsLabels) {
        setFailure('labels');
        return;
      }
      const options: TorrentAddOptions = {};
      if (start === 'start') options.paused = false;
      if (start === 'paused') options.paused = true;
      if (priority === '-1') options.bandwidthPriority = -1;
      if (priority === '0') options.bandwidthPriority = 0;
      if (priority === '1') options.bandwidthPriority = 1;
      if (torrentLabels.length) options.labels = torrentLabels;

      let directory: Folder | undefined = undefined;
      const directorySelect = form.elements.namedItem('directory') as HTMLSelectElement | null;
      if (directorySelect) {
        const directoryIndex = parseInt(directorySelect.value, 10);
        if (directoryIndex > -1 && config?.folders) {
          directory = config.folders[directoryIndex] as Folder;
        }
      }

      if (!client) {
        setFailure('send');
        showError(
          getMessage('OV_FL_ERROR') || 'Failed to add torrent',
          new Error('Client not ready')
        );
        return;
      }
      sendingRef.current = true;
      setSending(true);
      setFailure(null);
      try {
        await client.sendFiles(urls, directory?.path ?? undefined, options);
        dialogStore.close();
      } catch (err) {
        setFailure('send');
        showError(
          getMessage('OV_FL_ERROR') || 'Failed to add torrent',
          err instanceof Error ? err : new Error(String(err))
        );
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [client, config, dialogStore, labels, supportsLabels]
  );

  const folders = (config?.folders as Folder[] | undefined) || [];

  return (
    <Dialog onClose={handleClose} className="add-url-dialog">
      <div className="nf-notifi">
        <form onSubmit={handleSubmit}>
          <div className="nf-subItem">
            <label htmlFor={`${id}-url`}>{getMessage('Paste_a_torrent_URL')}</label>
            <input id={`${id}-url`} type="text" name="url" autoFocus required />
          </div>
          <DirectorySelect folders={folders} />
          <div className="nf-subItem">
            <label htmlFor={`${id}-start`}>{getMessage('addStartMode')}</label>
            <select id={`${id}-start`} name="start" defaultValue="default">
              <option value="default">{getMessage('addServerDefault')}</option>
              <option value="start">{getMessage('addStartNow')}</option>
              <option value="paused">{getMessage('addStartPaused')}</option>
            </select>
          </div>
          <div className="nf-subItem">
            <label htmlFor={`${id}-priority`}>{getMessage('addPriority')}</label>
            <select id={`${id}-priority`} name="priority" defaultValue="default">
              <option value="default">{getMessage('addServerDefault')}</option>
              <option value="-1">{getMessage('addPriorityLow')}</option>
              <option value="0">{getMessage('addPriorityNormal')}</option>
              <option value="1">{getMessage('addPriorityHigh')}</option>
            </select>
          </div>
          <div className="nf-subItem">
            <label htmlFor={`${id}-labels`}>{getMessage('addLabels')}</label>
            <input
              id={`${id}-labels`}
              name="labels"
              type="text"
              value={labels}
              onChange={(event) => setLabels(event.target.value)}
              disabled={!supportsLabels}
              aria-describedby={supportsLabels ? `${id}-labels-hint` : `${id}-labels-reason`}
            />
            <div id={`${id}-labels-hint`}>{getMessage('addLabelsHint')}</div>
            {!supportsLabels && <div id={`${id}-labels-reason`}>{labelsReason}</div>}
            {!supportsLabels && labels && (
              <button type="button" onClick={() => setLabels('')}>
                {getMessage('addClearLabels')}
              </button>
            )}
          </div>
          {failure && (
            <p role="alert">
              {failure === 'labels' ? labelsReason : getMessage('addResultUncertain')}
            </p>
          )}
          <div className="nf-subItem">
            <input
              type="submit"
              value={sending ? '...' : getMessage('DLG_BTN_OK')}
              disabled={sending}
            />
            <input onClick={handleClose} type="button" value={getMessage('DLG_BTN_CANCEL')} />
          </div>
        </form>
      </div>
    </Dialog>
  );
});

export default PutUrlDialog;
