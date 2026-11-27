import React, { type ReactNode } from 'react';
import HelpTooltip from '../../components/HelpTooltip';
import { getMessage } from '../../tools/i18n';
import { BG_UPDATE_INTERVAL, UI_UPDATE_INTERVAL } from '../../constants';
import { DEFAULT_SEED_TIME_LIMIT } from '../../types/seedTimeLimit';

type DefaultValue = boolean | number | string;
type Source = 'extension' | 'daemon';

const extensionDefaults: Record<string, DefaultValue> = {
  DLG_SETTINGS_4_CONN_16: '',
  DLG_SETTINGS_4_CONN_18: '',
  PRS_COL_IP: '',
  PRS_COL_PORT: 9091,
  requireAuthentication: false,
  guiPath: '',
  useSSL: false,
  path: '/transmission/rpc',
  language: 'Magyar',
  theme: '$themeSystem',
  showFreeSpace: true,
  hideSeedStatusItem: false,
  hideFinishStatusItem: false,
  showSpeedGraph: true,
  popupUpdateInterval: `${UI_UPDATE_INTERVAL} ms`,
  showNotificationOnDownloadComplete: true,
  displayActiveTorrentCountIcon: true,
  badgeColor: 'rgba(0, 0, 0, 0.40)',
  backgroundUpdateInterval: `${BG_UPDATE_INTERVAL} ms`,
  treeViewContextMenu: true,
  showDefaultFolderContextMenuItem: true,
  selectDownloadCategoryOnAddItemFromContextMenu: false,
  seedTimeLimitEnabled: DEFAULT_SEED_TIME_LIMIT.enabled,
  seedTimeLimitTracker: '',
  seedTimeLimitHours: `${DEFAULT_SEED_TIME_LIMIT.hours} h`,
  seedTimeLimitIncludeExisting: DEFAULT_SEED_TIME_LIMIT.includeExisting,
};

// Upstream daemon defaults verified against the tagged 2.94, 3.00, 4.0.0-4.0.6
// and 4.1.0-4.1.4 sources; unknown future releases must not be extrapolated.
const daemonDefaults: Record<string, DefaultValue> = {
  startAddedTorrents: true,
  trashOriginalTorrentFiles: false,
  peerLimitGlobal: 200,
  peerLimitPerTorrent: 50,
  seedRatioLimited: false,
  seedRatioLimit: '2.0',
  idleSeedingLimitEnabled: false,
  idleSeedingLimit: '30 min',
  downloadQueueEnabled: true,
  downloadQueueSize: 5,
  seedQueueEnabled: false,
  seedQueueSize: 10,
  queueStalledEnabled: true,
  queueStalledMinutes: '30 min',
  incompleteDirEnabled: false,
  incompleteDir: '$settingsDefaultDownloadDir',
  peerPort: 51413,
  portForwardingEnabled: true,
  encryption: '$encryptionPreferred',
  dhtEnabled: true,
  pexEnabled: true,
  utpEnabled: true,
  altSpeedTimeEnabled: false,
  altSpeedTimeBegin: '09:00',
  altSpeedTimeEnd: '17:00',
  altSpeedTimeDays: '$settingsDefaultAllDays',
  scriptTorrentDoneEnabled: false,
  scriptTorrentDoneFilename: '',
  blocklistEnable: false,
  blocklistUrl: 'http://www.example.com/blocklist',
};

export function getOptionDefaultText(option: string, source: Source, version?: string): string {
  let value: DefaultValue | undefined;
  let verifiedVersion: string | undefined;
  if (source === 'extension') {
    value = extensionDefaults[option];
  } else {
    const match = version?.match(/^(2\.94|3\.00|4\.0\.[0-6]|4\.1\.[0-4])(?:\s|$)/);
    verifiedVersion = match?.[1];
    if (verifiedVersion) {
      value = daemonDefaults[option];
      const is4 = verifiedVersion.startsWith('4.');
      if (option === 'encryption' && !is4) value = '$settingsDefaultEncryptionLegacy';
      if (option === 'lpdEnabled') value = is4;
      if (option === 'renamePartialFiles') value = !verifiedVersion.startsWith('4.0.');
      if (
        is4 &&
        [
          'scriptTorrentAddedEnabled',
          'scriptTorrentDoneSeedingEnabled',
          'scriptTorrentAddedFilename',
          'scriptTorrentDoneSeedingFilename',
        ].includes(option)
      ) {
        value = option.endsWith('Filename') ? '' : false;
      }
    }
  }
  if (value === undefined) return getMessage('settingsDefaultUnknown');
  const display =
    typeof value === 'boolean'
      ? getMessage(value ? 'settingsDefaultOn' : 'settingsDefaultOff')
      : value === ''
        ? getMessage('settingsDefaultEmpty')
        : typeof value === 'string' && value.startsWith('$')
          ? getMessage(value.slice(1))
          : String(value);
  return source === 'extension'
    ? getMessage('settingsExtensionDefault', display)
    : getMessage('settingsDaemonDefault', [verifiedVersion ?? '', display]);
}

interface Props {
  option: string;
  source: Source;
  version?: string;
  text?: string;
  label?: string;
}

export function OptionDefaultHelp({ option, source, version, text, label }: Props) {
  const description = getOptionDefaultText(option, source, version);
  return (
    <HelpTooltip
      label={label ?? getMessage(option)}
      text={text ? `${text}\n\n${description}` : description}
    />
  );
}

export default function OptionWithDefault({ children, ...props }: Props & { children: ReactNode }) {
  return (
    <div className="option-with-help">
      {children}
      <OptionDefaultHelp {...props} />
    </div>
  );
}
