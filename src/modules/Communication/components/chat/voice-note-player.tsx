import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { Play, Pause, Mic } from 'lucide-react-native';
import { voicePlayer, type PlaybackProgress } from '../../lib/voice-player';

const BAR_COUNT = 28;

const formatDuration = (ms: number): string => {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${`${s}`.padStart(2, '0')}`;
};

/** Deterministic decorative waveform — seeded by message id, like the guide suggests. */
const waveformFor = (seed: number): number[] => {
  const bars: number[] = [];
  let x = seed || 1;
  for (let i = 0; i < BAR_COUNT; i += 1) {
    x = (x * 9301 + 49297) % 233280;
    bars.push(0.25 + (x / 233280) * 0.75);
  }
  return bars;
};

interface VoiceNotePlayerProps {
  messageId: number;
  url: string;
  durationMs: number;
  isMine: boolean;
  played: boolean;
  onFirstPlay?: () => void;
}

export function VoiceNotePlayer({ messageId, url, durationMs, isMine, played, onFirstPlay }: VoiceNotePlayerProps) {
  const [progress, setProgress] = useState<PlaybackProgress>({ positionMs: 0, durationMs, playing: false });
  const [paused, setPaused] = useState(false);
  const [starting, setStarting] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const bars = useMemo(() => waveformFor(messageId), [messageId]);

  useEffect(() => voicePlayer.subscribe(messageId, (p) => {
    setProgress((prev) => ({
      positionMs: p.positionMs >= 0 ? p.positionMs : prev.positionMs,
      durationMs: p.durationMs > 0 ? p.durationMs : prev.durationMs,
      playing: p.playing,
    }));
    if (!p.playing) setPaused(false);
  }), [messageId]);

  const effectiveDuration = durationMs || progress.durationMs;
  const ratio = effectiveDuration > 0 ? Math.min(1, progress.positionMs / effectiveDuration) : 0;
  const isPlayingHere = progress.playing && voicePlayer.isActive(messageId);

  const tint = isMine ? '#ffffff' : '#7C3AED';
  const dimTint = isMine ? 'rgba(255,255,255,0.45)' : 'rgba(124,58,237,0.3)';
  const micColor = played || hasPlayed ? '#53bdeb' : tint;

  const toggle = async () => {
    if (isPlayingHere) {
      await voicePlayer.pause();
      setPaused(true);
      return;
    }
    if (paused && voicePlayer.isActive(messageId)) {
      await voicePlayer.resume();
      setPaused(false);
      return;
    }
    setStarting(true);
    if (!hasPlayed) {
      setHasPlayed(true);
      onFirstPlay?.();
    }
    await voicePlayer.play(messageId, url);
    setStarting(false);
  };

  return (
    <View className="flex-row items-center py-1" style={{ minWidth: 200 }}>
      <Pressable
        onPress={toggle}
        className="rounded-full items-center justify-center mr-2"
        style={{
          width: 36,
          height: 36,
          backgroundColor: isMine ? '#ffffff' : '#7C3AED',
          shadowColor: '#000',
          shadowOpacity: 0.15,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
          elevation: 2,
        }}
        hitSlop={6}
      >
        {starting ? (
          <ActivityIndicator size="small" color={isMine ? '#7C3AED' : '#ffffff'} />
        ) : isPlayingHere ? (
          <Pause size={17} color={isMine ? '#7C3AED' : '#ffffff'} fill={isMine ? '#7C3AED' : '#ffffff'} />
        ) : (
          <Play size={17} color={isMine ? '#7C3AED' : '#ffffff'} fill={isMine ? '#7C3AED' : '#ffffff'} style={{ marginLeft: 2 }} />
        )}
      </Pressable>

      <View className="flex-row items-end flex-1 mr-2" style={{ height: 26, gap: 2.5 }}>
        {bars.map((h, i) => {
          const filled = ratio > 0 && i / BAR_COUNT <= ratio;
          return (
            <View
              key={i}
              style={{
                width: 3,
                height: Math.max(4, h * 24),
                borderRadius: 1.5,
                backgroundColor: filled ? tint : dimTint,
              }}
            />
          );
        })}
      </View>

      <Text className="text-[11px] mr-1.5" style={{ color: isMine ? 'rgba(255,255,255,0.85)' : '#52525b' }}>
        {formatDuration(isPlayingHere || paused ? progress.positionMs : effectiveDuration)}
      </Text>
      <Mic size={13} color={micColor} />
    </View>
  );
}
