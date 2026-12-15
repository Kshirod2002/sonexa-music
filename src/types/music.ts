import type { AudiusTrack } from '../services/audius';

export type SonexaTrack = AudiusTrack & {
  audio_url?: string;
  artist?: string;
};

export type RegionalCategory =
  | 'bollywood'
  | 'hindi'
  | 'southIndian'
  | 'punjabi'
  | 'ollywood'
  | 'sambalpuri'
  | 'bhojpuri'
  | 'bhajan'
  | 'kpop';