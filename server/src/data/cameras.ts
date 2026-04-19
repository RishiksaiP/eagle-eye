import type { Camera } from '../../../shared/types';
import { COLUMBUS_CAMERAS } from '../../../shared/cameras/columbus';

// Build camera list from the Columbus manifest
export const CAMERAS: Camera[] = COLUMBUS_CAMERAS
  .filter((entry) => entry.active)
  .sort((a, b) => a.priority - b.priority)
  .map((entry) => ({
    id: entry.id,
    name: entry.name,
    roadway: entry.roadway,
    direction: entry.direction,
    locationLabel: entry.locationLabel,
    district: entry.zone,
    latitude: entry.latitude ?? 0,
    longitude: entry.longitude ?? 0,
    sourcePageUrl: entry.sourcePageUrl,
    snapshotUrl: `/api/cameras/${entry.id}/snapshot`,
    status: 'good' as const,
    lastUpdatedAt: new Date().toISOString(),
    stale: false,
    tags: entry.tags,
  }));
