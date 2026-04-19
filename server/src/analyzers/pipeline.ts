// Eagle Eye — Analysis Pipeline
// Builds normalized AnalysisInput objects from camera data for the analyzer.

import type { Camera } from '../../../shared/types';
import type { AnalysisInput } from '../../../shared/types/analysis';

/**
 * Build a standardized AnalysisInput from a Camera and optional image data.
 * Used by the analysis pipeline to normalize input before sending to any provider.
 */
export function buildAnalysisInput(
  camera: Camera,
  options?: {
    imageBuffer?: Buffer;
    imageMimeType?: string;
    mode?: 'normal' | 'demo';
    previousFrameUrl?: string;
  }
): AnalysisInput {
  return {
    cameraId: camera.id,
    cameraName: camera.name,
    imageUrl: `/api/cameras/${camera.id}/snapshot`,
    imageBuffer: options?.imageBuffer,
    imageMimeType: options?.imageMimeType || 'image/jpeg',
    timestamp: new Date().toISOString(),
    roadway: camera.roadway,
    direction: camera.direction,
    locationLabel: camera.locationLabel,
    mode: options?.mode || 'normal',
    previousFrameUrl: options?.previousFrameUrl,
  };
}
