export interface AudioChannelSettings {
  enabled: boolean;
  volume: number;
}

export interface Settings {
  sound: AudioChannelSettings;
  music: AudioChannelSettings;
}
