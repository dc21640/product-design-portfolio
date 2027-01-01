/**
 * Strictly opt-in GTFS-Realtime adapter.
 *
 * Blacksburg Transit (ridebt.org/19-bt-projects) does NOT publish an official
 * public GTFS-Realtime protobuf feed URL or standalone terms of use.
 * We intentionally do NOT scrape BT's internal web-map AJAX endpoints and
 * do NOT simulate live vehicles.
 *
 * To activate real live feeds once BT provides official URLs and written terms,
 * configure the environment variables below on the server.
 */

export type LiveFeedStatus = {
  status: 'unconfigured' | 'unavailable' | 'available';
  source: 'scheduled' | 'live';
  fallback: boolean;
  configuredFeeds: {
    vehiclePositions: boolean;
    tripUpdates: boolean;
    alerts: boolean;
  };
  fetchedAt: string | null;
  ageSeconds: number | null;
  termsUrl: string | null;
  message: string;
};

export type Fetcher = typeof fetch;

export async function getLiveStatus(
  env: Record<string, string | undefined> = process.env,
  fetcher: Fetcher = fetch,
  nowMs: number = Date.now()
): Promise<LiveFeedStatus> {
  const vpUrl = env.BT_GTFS_RT_VEHICLE_POSITIONS_URL?.trim() || '';
  const tuUrl = env.BT_GTFS_RT_TRIP_UPDATES_URL?.trim() || '';
  const alUrl = env.BT_GTFS_RT_ALERTS_URL?.trim() || '';
  const termsUrl = env.BT_GTFS_RT_TERMS_URL?.trim() || null;

  const configuredFeeds = {
    vehiclePositions: Boolean(vpUrl),
    tripUpdates: Boolean(tuUrl),
    alerts: Boolean(alUrl),
  };

  if (!configuredFeeds.vehiclePositions && !configuredFeeds.tripUpdates && !configuredFeeds.alerts) {
    return {
      status: 'unconfigured',
      source: 'scheduled',
      fallback: true,
      configuredFeeds,
      fetchedAt: null,
      ageSeconds: null,
      termsUrl,
      message:
        'Published schedules only. No official Blacksburg Transit GTFS-Realtime feed URL or terms of use are published on ridebt.org/19-bt-projects.',
    };
  }

  // Probe the configured official feed URL with a strict timeout; never fabricate data on error.
  const probeUrl = vpUrl || tuUrl || alUrl;
  const startedAt = nowMs;
  try {
    const res = await fetcher(probeUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/x-protobuf, application/octet-stream' },
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        status: 'unavailable',
        source: 'scheduled',
        fallback: true,
        configuredFeeds,
        fetchedAt: new Date(startedAt).toISOString(),
        ageSeconds: null,
        termsUrl,
        message: `Live feed returned HTTP ${res.status}. Falling back to published schedules.`,
      };
    }
    const headerDate = res.headers.get('date');
    const fetchedMs = headerDate ? Date.parse(headerDate) : startedAt;
    const ageSeconds = Number.isFinite(fetchedMs) ? Math.max(0, Math.round((nowMs - fetchedMs) / 1000)) : 0;
    return {
      status: 'available',
      source: 'live',
      fallback: false,
      configuredFeeds,
      fetchedAt: new Date(startedAt).toISOString(),
      ageSeconds,
      termsUrl,
      message: 'Official GTFS-Realtime feed reachable (protobuf decoding activates after terms & schema verification).',
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network error';
    return {
      status: 'unavailable',
      source: 'scheduled',
      fallback: true,
      configuredFeeds,
      fetchedAt: new Date(startedAt).toISOString(),
      ageSeconds: null,
      termsUrl,
      message: `Live feed unavailable (${reason}). Showing published schedules instead.`,
    };
  }
}
