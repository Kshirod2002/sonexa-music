
import {
  registerPlugin,
  Capacitor,
  type PluginListenerHandle,
} from '@capacitor/core';

export interface SonexaQueueTrack {
  id: string;
  url: string;
  title: string;
  artist: string;
  artwork?: string;
}

export interface SonexaPlayerPlugin {
  getConnectionStatus(): Promise<{
    connected: boolean;
  }>;

  setTrack(options: {
    id?: string;
    url: string;
    title: string;
    artist: string;
    artwork?: string;
  }): Promise<void>;

  setQueue(options: {
    tracks: SonexaQueueTrack[];
    startIndex: number;
  }): Promise<void>;

  play(): Promise<void>;
  pause(): Promise<void>;

  seek(options: {
    positionMs: number;
  }): Promise<void>;

  setVolume(options: {
    volume: number;
  }): Promise<void>;

  setShuffleMode(options: {
    enabled: boolean;
  }): Promise<void>;

  setRepeatMode(options: {
    enabled: boolean;
  }): Promise<void>;

  getPlayerState(): Promise<{
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    isReady: boolean;
    currentMediaId: string;
  }>;

  // Existing native track-change event.
  addListener(
    eventName: 'trackChanged',
    listenerFunc: (event: {
      mediaId: string;
      reason: number;
    }) => void,
  ): Promise<PluginListenerHandle>;

  // Android notification / Bluetooth Next command.
  addListener(
    eventName: 'remoteNext',
    listenerFunc: () => void,
  ): Promise<PluginListenerHandle>;

  // Android notification / Bluetooth Previous command.
  addListener(
    eventName: 'remotePrevious',
    listenerFunc: () => void,
  ): Promise<PluginListenerHandle>;

  // Native Android playback completed.
  addListener(
    eventName: 'trackEnded',
    listenerFunc: () => void,
  ): Promise<PluginListenerHandle>;
}

const SonexaPlayer =
  registerPlugin<SonexaPlayerPlugin>('SonexaPlayer');

export const isNativeAndroid = (): boolean => {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === 'android'
  );
};

export default SonexaPlayer;
