import { getMessage } from '../tools/i18n';
import TransmissionTransport from './TransmissionTransport';
import type { TorrentId } from '../types';
import type { TransmissionResponse } from './TransmissionTransport';
import type { TorrentAddOptions, TorrentTransferLimits } from '../types/transmission';
import SeedTimeLimitService from './SeedTimeLimitService';
import type { SeedTimeLimitInput, SeedTimeLimitRule } from '../types/seedTimeLimit';
import getLogger from '../tools/getLogger';
import TorrentService, {
  type NormalizedTorrent,
  type PeerData,
  type TorrentDetailData,
} from './TorrentService';
import FileService, { type NormalizedFile } from './FileService';
import SettingsService, {
  type NormalizedSettings,
  type NormalizedSessionStats,
  type NormalizedBandwidthGroup,
  type DownloadDirectories,
} from './SettingsService';

interface BgStore {
  config: {
    url: string;
    authenticationRequired: boolean;
    login: string;
    password: string;
    showDownloadCompleteNotifications: boolean;
    needsTrackerStats: boolean;
    seedTimeLimits: SeedTimeLimitRule[];
    setKeyValue(options: Record<string, unknown>): void;
  };
  client: {
    incompleteTorrentIds: number[];
    downloadingCount: number;
    torrentIds: number[];
    removeTorrentByIds: (ids: TorrentId[]) => void;
    syncChanges: (torrents: NormalizedTorrent[]) => void;
    sync: (torrents: NormalizedTorrent[]) => void;
    torrents: Map<
      number,
      { stateText: string; hashString?: string; downloaded?: number; completedTime?: number }
    >;
    currentSpeed: { downloadSpeed: number; uploadSpeed: number };
    speedRoll: {
      add: (download: number, upload: number) => void;
      setData: (data: { download: number; upload: number; time: number }[]) => void;
      data: { download: number; upload: number; time: number }[];
    };
    setSettings: (settings: NormalizedSettings) => void;
    invalidateRpcVersion: () => void;
    lastErrorMessage?: string;
    setLastErrorMessage: (message: string | undefined) => void;
  };
  flushClient: () => void;
}

interface Bg {
  bgStore: BgStore;
  daemon: { isActive: boolean; start: () => void };
  torrentCompleteNotify: (torrent: { stateText: string }) => void;
  torrentAddedNotify: (torrent: { id: number; name?: string }) => void;
  torrentIsExistsNotify: (torrent: { id: number; name?: string }) => void;
  torrentErrorNotify: (message: string) => void;
}

class TransmissionClient {
  getActiveTrackerHosts(serverUrl: string) {
    return this.settingsService.getActiveTrackerHosts(serverUrl);
  }
  private transport: TransmissionTransport;
  private torrentService: TorrentService;
  private fileService: FileService;
  private settingsService: SettingsService;
  private seedTimeLimitService: SeedTimeLimitService;
  private seedTimeLimitError: string | undefined;

  constructor(private bg: Bg) {
    const bgStore = bg.bgStore;

    this.transport = new TransmissionTransport({
      url: bgStore.config.url,
      getConfig: () => bgStore.config,
      onConnected: () => {
        if (!bg.daemon.isActive) {
          bg.daemon.start();
        }
      },
      onTokenRefresh: async (method) => {
        this.torrentService.resetResponseTime();
        this.invalidateVersion();
        if (method !== 'session-get') await this.refreshVersion();
      },
      onConnectionFailure: () => this.invalidateVersion(),
    });

    this.torrentService = new TorrentService({
      transport: this.transport,
      clientStore: bgStore.client,
      notifier: bg,
      getShowNotifications: () => bgStore.config.showDownloadCompleteNotifications,
      // Only pay for trackerStats when a column that displays it is visible
      getNeedsTrackerStats: () => bgStore.config.needsTrackerStats,
    });

    this.fileService = new FileService(this.transport);

    this.settingsService = new SettingsService(this.transport, (settings) =>
      bgStore.client.setSettings(settings)
    );
    this.seedTimeLimitService = new SeedTimeLimitService(this.transport, () => bgStore.config);
  }

  private versionPromise: Promise<void> | null = null;

  private invalidateVersion(): void {
    this.transport.rpcVersion = 0;
    this.bg.bgStore.client.invalidateRpcVersion();
  }

  private refreshVersion(): Promise<void> {
    if (!this.versionPromise) {
      this.versionPromise = this.settingsService.updateSettings(false).finally(() => {
        this.versionPromise = null;
      });
    }
    return this.versionPromise;
  }

  private ensureVersion(): Promise<void> {
    if (this.transport.rpcVersion > 0) return Promise.resolve();
    return this.refreshVersion().catch((err) => {
      getLogger('TransmissionClient').error('Unable to verify RPC version', err);
    });
  }

  // Torrent operations
  updateTorrents(force?: boolean): Promise<TransmissionResponse> {
    return this.ensureVersion()
      .then(() => this.torrentService.updateTorrents(force))
      .then(async (response) => {
        // A failed opt-in rule must not disable normal polling; report it in the footer and a notification.
        try {
          const result = await this.seedTimeLimitService.check();
          if (result === 'checked' && this.seedTimeLimitError) {
            if (this.bg.bgStore.client.lastErrorMessage === this.seedTimeLimitError) {
              this.bg.bgStore.client.setLastErrorMessage(undefined);
            }
            this.seedTimeLimitError = undefined;
          }
        } catch (err) {
          const message = `${getMessage('seedTimeLimit')}: ${
            err instanceof Error ? err.message : String(err)
          }`;
          getLogger('SeedTimeLimit').error('Enforcement failed', err);
          this.bg.bgStore.client.setLastErrorMessage(message);
          if (this.seedTimeLimitError !== message) this.bg.torrentErrorNotify(message);
          this.seedTimeLimitError = message;
        }
        return response;
      });
  }
  getSeedTimeLimitTrackers(): Promise<string[]> {
    return this.seedTimeLimitService.getTrackers();
  }
  previewSeedTimeLimit(input: SeedTimeLimitInput): Promise<number> {
    return this.seedTimeLimitService.preview(input);
  }
  setSeedTimeLimit(input: SeedTimeLimitInput): Promise<SeedTimeLimitRule> {
    return this.seedTimeLimitService.save(input);
  }
  removeSeedTimeLimit(tracker: string): Promise<void> {
    return this.seedTimeLimitService.remove(tracker);
  }
  start(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.start(ids);
  }
  forcestart(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.forcestart(ids);
  }
  stop(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.stop(ids);
  }
  recheck(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.recheck(ids);
  }
  removetorrent(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.removetorrent(ids);
  }
  removedatatorrent(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.removedatatorrent(ids);
  }
  rename(ids: TorrentId[], path: string, name: string): Promise<TransmissionResponse> {
    return this.torrentService.rename(ids, path, name);
  }
  torrentSetLocation(ids: TorrentId[], location: string): Promise<TransmissionResponse> {
    return this.torrentService.torrentSetLocation(ids, location);
  }
  setLabels(ids: TorrentId[], labels: string[]): Promise<TransmissionResponse> {
    return this.torrentService.setLabels(ids, labels);
  }
  setBandwidthPriority(ids: TorrentId[], priority: number): Promise<TransmissionResponse> {
    return this.torrentService.setBandwidthPriority(ids, priority);
  }
  setSequentialDownload(ids: TorrentId[], enabled: boolean): Promise<TransmissionResponse> {
    return this.torrentService.setSequentialDownload(ids, enabled);
  }
  reannounce(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.reannounce(ids);
  }
  queueTop(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.queueTop(ids);
  }
  queueUp(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.queueUp(ids);
  }
  queueDown(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.queueDown(ids);
  }
  queueBottom(ids: TorrentId[]): Promise<TransmissionResponse> {
    return this.torrentService.queueBottom(ids);
  }
  async sendFiles(
    urls: string[],
    directory?: string,
    options?: TorrentAddOptions
  ): Promise<TransmissionResponse> {
    if (options?.labels?.length && this.transport.rpcVersion === 0) await this.refreshVersion();
    return this.torrentService.sendFiles(urls, directory, options);
  }
  putTorrent(
    data: { blob?: Blob; url?: string },
    directory?: string,
    options?: TorrentAddOptions
  ): Promise<void> {
    return this.torrentService.putTorrent(data, directory, options);
  }
  getPeers(id: TorrentId): Promise<PeerData[]> {
    return this.torrentService.getPeers(id);
  }
  getTorrentDetails(id: TorrentId): Promise<TorrentDetailData> {
    return this.torrentService.getTorrentDetails(id);
  }
  setTorrentTransferLimits(
    id: number,
    limits: TorrentTransferLimits
  ): Promise<TorrentTransferLimits> {
    return this.torrentService.setTransferLimits(id, limits);
  }
  setTrackerList(ids: TorrentId[], trackerList: string): Promise<TransmissionResponse> {
    return this.torrentService.setTrackerList(ids, trackerList);
  }
  setSeedLimits(
    ids: TorrentId[],
    seedRatioMode: number,
    seedRatioLimit: number,
    seedIdleMode: number,
    seedIdleLimit: number
  ): Promise<TransmissionResponse> {
    return this.torrentService.setSeedLimits(
      ids,
      seedRatioMode,
      seedRatioLimit,
      seedIdleMode,
      seedIdleLimit
    );
  }

  // Per-torrent limits (torrent-set)
  setTorrentDownloadLimit(
    ids: TorrentId[],
    limit: number,
    enabled: boolean
  ): Promise<TransmissionResponse> {
    return this.torrentService.setDownloadLimit(ids, limit, enabled);
  }
  setTorrentUploadLimit(
    ids: TorrentId[],
    limit: number,
    enabled: boolean
  ): Promise<TransmissionResponse> {
    return this.torrentService.setUploadLimit(ids, limit, enabled);
  }
  setTorrentHonorsSessionLimits(ids: TorrentId[], enabled: boolean): Promise<TransmissionResponse> {
    return this.torrentService.setHonorsSessionLimits(ids, enabled);
  }
  setTorrentPeerLimit(ids: TorrentId[], limit: number): Promise<TransmissionResponse> {
    return this.torrentService.setPeerLimit(ids, limit);
  }
  setTorrentQueuePosition(ids: TorrentId[], position: number): Promise<TransmissionResponse> {
    return this.torrentService.setQueuePosition(ids, position);
  }
  setTorrentGroup(ids: TorrentId[], group: string): Promise<TransmissionResponse> {
    return this.torrentService.setGroup(ids, group);
  }

  // File operations
  getFileList(id: TorrentId): Promise<NormalizedFile[]> {
    return this.fileService.getFileList(id);
  }
  setPriority(id: TorrentId, level: number, idxs: number[]): Promise<unknown[]> {
    return this.fileService.setPriority(id, level, idxs);
  }

  // Settings operations
  updateSettings(): Promise<void> {
    return this.settingsService.updateSettings();
  }
  getSessionStats(): Promise<NormalizedSessionStats> {
    return this.settingsService.getSessionStats();
  }
  getDownloadDirectories(): Promise<DownloadDirectories> {
    return this.settingsService.getDownloadDirectories();
  }
  getFreeSpace(
    path: string,
    serverUrl?: string
  ): Promise<{ path: string; sizeBytes: number; totalSize?: number }> {
    return this.settingsService.getFreeSpace(path, serverUrl);
  }
  getGroups(names?: string[]): Promise<NormalizedBandwidthGroup[]> {
    return this.settingsService.getGroups(names);
  }
  setSessionGroup(
    name: string,
    options: {
      honorsSessionLimits?: boolean;
      speedLimitDown?: number;
      speedLimitDownEnabled?: boolean;
      speedLimitUp?: number;
      speedLimitUpEnabled?: boolean;
    }
  ): Promise<void> {
    return this.settingsService.setGroup(name, options);
  }
  setDownloadSpeedLimitEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setDownloadSpeedLimitEnabled(enabled);
  setDownloadSpeedLimit = (speed: number): Promise<void> =>
    this.settingsService.setDownloadSpeedLimit(speed);
  setUploadSpeedLimitEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setUploadSpeedLimitEnabled(enabled);
  setUploadSpeedLimit = (speed: number): Promise<void> =>
    this.settingsService.setUploadSpeedLimit(speed);
  setAltSpeedEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setAltSpeedEnabled(enabled);
  setAltDownloadSpeedLimit = (speed: number): Promise<void> =>
    this.settingsService.setAltDownloadSpeedLimit(speed);
  setAltUploadSpeedLimit = (speed: number): Promise<void> =>
    this.settingsService.setAltUploadSpeedLimit(speed);
  setBlocklistEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setBlocklistEnabled(enabled);
  setBlocklistUrl = (url: string): Promise<void> => this.settingsService.setBlocklistUrl(url);
  blocklistUpdate(): Promise<{ blocklistSize: number }> {
    return this.settingsService.blocklistUpdate();
  }
  setPeerLimitGlobal = (limit: number): Promise<void> =>
    this.settingsService.setPeerLimitGlobal(limit);
  setPeerLimitPerTorrent = (limit: number): Promise<void> =>
    this.settingsService.setPeerLimitPerTorrent(limit);
  setSeedRatioLimited = (enabled: boolean): Promise<void> =>
    this.settingsService.setSeedRatioLimited(enabled);
  setSeedRatioLimit = (limit: number): Promise<void> =>
    this.settingsService.setSeedRatioLimit(limit);
  setIdleSeedingLimitEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setIdleSeedingLimitEnabled(enabled);
  setIdleSeedingLimit = (limit: number): Promise<void> =>
    this.settingsService.setIdleSeedingLimit(limit);
  setPeerPort = (port: number): Promise<void> => this.settingsService.setPeerPort(port);
  setPortForwardingEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setPortForwardingEnabled(enabled);
  setEncryption = (mode: string): Promise<void> => this.settingsService.setEncryption(mode);
  setDhtEnabled = (enabled: boolean): Promise<void> => this.settingsService.setDhtEnabled(enabled);
  setPexEnabled = (enabled: boolean): Promise<void> => this.settingsService.setPexEnabled(enabled);
  setLpdEnabled = (enabled: boolean): Promise<void> => this.settingsService.setLpdEnabled(enabled);
  setUtpEnabled = (enabled: boolean): Promise<void> => this.settingsService.setUtpEnabled(enabled);
  setIncompleteDirEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setIncompleteDirEnabled(enabled);
  setIncompleteDir = (dir: string): Promise<void> => this.settingsService.setIncompleteDir(dir);
  setRenamePartialFiles = (enabled: boolean): Promise<void> =>
    this.settingsService.setRenamePartialFiles(enabled);
  setDownloadQueueEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setDownloadQueueEnabled(enabled);
  setDownloadQueueSize = (size: number): Promise<void> =>
    this.settingsService.setDownloadQueueSize(size);
  setSeedQueueEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setSeedQueueEnabled(enabled);
  setSeedQueueSize = (size: number): Promise<void> => this.settingsService.setSeedQueueSize(size);
  setQueueStalledEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setQueueStalledEnabled(enabled);
  setQueueStalledMinutes = (minutes: number): Promise<void> =>
    this.settingsService.setQueueStalledMinutes(minutes);
  setStartAddedTorrents = (enabled: boolean): Promise<void> =>
    this.settingsService.setStartAddedTorrents(enabled);
  setTrashOriginalTorrentFiles = (enabled: boolean): Promise<void> =>
    this.settingsService.setTrashOriginalTorrentFiles(enabled);
  setAltSpeedTimeEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setAltSpeedTimeEnabled(enabled);
  setAltSpeedTimeBegin = (minutes: number): Promise<void> =>
    this.settingsService.setAltSpeedTimeBegin(minutes);
  setAltSpeedTimeEnd = (minutes: number): Promise<void> =>
    this.settingsService.setAltSpeedTimeEnd(minutes);
  setAltSpeedTimeDay = (day: number): Promise<void> => this.settingsService.setAltSpeedTimeDay(day);
  setScriptTorrentDoneEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setScriptTorrentDoneEnabled(enabled);
  setScriptTorrentDoneFilename = (filename: string): Promise<void> =>
    this.settingsService.setScriptTorrentDoneFilename(filename);
  // v4.0.0+ session-set methods
  setScriptTorrentAddedEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setScriptTorrentAddedEnabled(enabled);
  setScriptTorrentAddedFilename = (filename: string): Promise<void> =>
    this.settingsService.setScriptTorrentAddedFilename(filename);
  setScriptTorrentDoneSeedingEnabled = (enabled: boolean): Promise<void> =>
    this.settingsService.setScriptTorrentDoneSeedingEnabled(enabled);
  setScriptTorrentDoneSeedingFilename = (filename: string): Promise<void> =>
    this.settingsService.setScriptTorrentDoneSeedingFilename(filename);
  setDefaultTrackers = (trackers: string): Promise<void> =>
    this.settingsService.setDefaultTrackers(trackers);
  portTest(ipProtocol?: 'ipv4' | 'ipv6'): Promise<boolean> {
    return this.settingsService.portTest(ipProtocol);
  }

  destroy(): void {
    // Cleanup
  }
}

export default TransmissionClient;
