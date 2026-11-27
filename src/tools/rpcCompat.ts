import ErrorWithCode from './ErrorWithCode';

/**
 * RPC version compatibility.
 *
 * The extension always speaks the legacy bespoke protocol on
 * /transmission/rpc with the legacy camelCase/kebab-case argument names,
 * which every daemon from 2.x through 4.2 accepts (snake_case is only
 * mandatory for the new JSON-RPC 2.0 protocol introduced in 4.1).
 * Feature availability is gated on the daemon's reported rpc-version.
 */

/** Transmission 3.00: torrent labels */
export const RPC_VERSION_3 = 16;
/** Transmission 4.0.0: groups, default-trackers, trackerList, script-torrent-added, ... */
export const RPC_VERSION_4 = 17;
/** Transmission 4.1.0: sequential download, port-test ip-protocol, ... */
export const RPC_VERSION_4_1 = 18;

/**
 * Translate known semantic RPC versions to the feature thresholds used below.
 * The integer remains the fallback for older daemons.
 */
export function effectiveRpcVersion(rpcVersion: number, rpcVersionSemver?: string): number {
  const match =
    typeof rpcVersionSemver === 'string' ? rpcVersionSemver.match(/^(\d+)\.(\d+)\.(\d+)$/) : null;
  if (match) {
    const major = Number(match[1]);
    const minor = Number(match[2]);
    if (major === 6) return RPC_VERSION_4_1;
    if (major === 5 && minor >= 3) return RPC_VERSION_4;
    if (major === 5 && minor === 2) return RPC_VERSION_3;
    if (major === 5 && minor < 2) return 15;
    if (major > 6) return 0;
  }
  return Number.isInteger(rpcVersion) && rpcVersion > 0 ? rpcVersion : 0;
}

export interface RpcFeatures {
  labels: boolean;
  groups: boolean;
  defaultTrackers: boolean;
  trackerList: boolean;
  scriptTorrentAdded: boolean;
  extendedFileInfo: boolean;
  sequentialDownload: boolean;
  portTestIpProtocol: boolean;
}

/** Feature availability for a daemon rpc-version; all false while unknown (0). */
export function getRpcFeatures(rpcVersion: number, rpcVersionSemver?: string): RpcFeatures {
  rpcVersion = effectiveRpcVersion(rpcVersion, rpcVersionSemver);
  return {
    labels: rpcVersion >= RPC_VERSION_3,
    groups: rpcVersion >= RPC_VERSION_4,
    defaultTrackers: rpcVersion >= RPC_VERSION_4,
    trackerList: rpcVersion >= RPC_VERSION_4,
    scriptTorrentAdded: rpcVersion >= RPC_VERSION_4,
    extendedFileInfo: rpcVersion >= RPC_VERSION_4,
    sequentialDownload: rpcVersion >= RPC_VERSION_4_1,
    portTestIpProtocol: rpcVersion >= RPC_VERSION_4_1,
  };
}

/**
 * Backstop guard for calls the UI should already have hidden.
 */
export function assertRpcVersion(rpcVersion: number, min: number, what: string): void {
  if (rpcVersion <= 0) {
    throw new ErrorWithCode(`${what}: RPC version is unknown`, 'UNKNOWN_RPC_VERSION');
  }
  if (rpcVersion < min) {
    throw new ErrorWithCode(
      `${what} requires Transmission RPC ${min}+ (daemon reports ${rpcVersion})`,
      'UNSUPPORTED_RPC_VERSION'
    );
  }
}

/** Read a key trying snake_case then kebab-case (defensive incoming read) */
export function readKey<T>(obj: Record<string, unknown>, kebabKey: string, fallback: T): T {
  const snakeKey = kebabKey.replace(/-/g, '_');
  return (obj[snakeKey] ?? obj[kebabKey] ?? fallback) as T;
}
