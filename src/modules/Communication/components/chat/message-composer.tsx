import React, { useEffect, useRef, useState } from 'react';
import { View, TextInput, Pressable, Text, ActivityIndicator, Modal } from 'react-native';
import { Send, Paperclip, Mic, Camera, Image as ImageIcon, FileText, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { captureImageFromCamera, pickDocument, pickImageFromLibrary } from '../../lib/attachments';
import { audioRecorder } from '../../lib/voice-player';
import type { MessageType, RnFileUpload } from '../../types/message.types';

const VIOLET = '#7C3AED';

interface MessageComposerProps {
  initialValue?: string;
  onSend: (body: string) => void;
  onSendFile?: (file: RnFileUpload, type: MessageType, durationMs?: number) => void;
  onTyping?: (isTyping: boolean, kind?: 'text' | 'voice') => void;
  disabled?: boolean;
  placeholder?: string;
}

export function MessageComposer({ initialValue, onSend, onSendFile, onTyping, disabled, placeholder }: MessageComposerProps) {
  const { t } = useTranslation();
  const [text, setText] = useState(initialValue ?? '');
  const [attachOpen, setAttachOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordMs, setRecordMs] = useState(0);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const voiceTypingTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const isTypingRef = useRef(false);
  const recordStartRef = useRef(0);
  const recordingRef = useRef(false);

  useEffect(() => () => {
    if (recordTimer.current) clearInterval(recordTimer.current);
    if (voiceTypingTimer.current) clearInterval(voiceTypingTimer.current);
  }, []);

  const handleChange = (value: string) => {
    setText(value);
    if (!onTyping) return;
    if (value.length > 0 && !isTypingRef.current) {
      isTypingRef.current = true;
      onTyping(true);
    }
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      isTypingRef.current = false;
      onTyping(false);
    }, 3000);
  };

  const handleSend = () => {
    const body = text.trim();
    if (!body) return;
    onSend(body);
    setText('');
    if (onTyping && isTypingRef.current) {
      isTypingRef.current = false;
      onTyping(false);
    }
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
  };

  /* ---------- Attachments ---------- */
  const sendPicked = (file: RnFileUpload | null, type: MessageType) => {
    if (file && onSendFile) onSendFile(file, type);
  };

  const handlePickCamera = async () => {
    setAttachOpen(false);
    sendPicked(await captureImageFromCamera().catch(() => null), 'image');
  };
  const handlePickGallery = async () => {
    setAttachOpen(false);
    sendPicked(await pickImageFromLibrary().catch(() => null), 'image');
  };
  const handlePickDocument = async () => {
    setAttachOpen(false);
    const picked = await pickDocument().catch(() => null);
    if (picked && onSendFile) onSendFile(picked.file, picked.messageType);
  };

  /* ---------- Voice recording ---------- */
  const startRecording = async () => {
    if (recordingRef.current) return;
    try {
      await audioRecorder.startRecorder();
      audioRecorder.addRecordBackListener(() => undefined);
      recordingRef.current = true;
      recordStartRef.current = Date.now();
      setRecordMs(0);
      setRecording(true);
      onTyping?.(true, 'voice');
      voiceTypingTimer.current = setInterval(() => onTyping?.(true, 'voice'), 2000);
      recordTimer.current = setInterval(() => setRecordMs(Date.now() - recordStartRef.current), 200);
    } catch {
      // mic permission denied — stay silent, user sees nothing happen
    }
  };

  const stopRecording = async (send: boolean) => {
    if (!recordingRef.current) return;
    recordingRef.current = false;
    if (recordTimer.current) clearInterval(recordTimer.current);
    if (voiceTypingTimer.current) clearInterval(voiceTypingTimer.current);
    setRecording(false);
    onTyping?.(false, 'voice');
    try {
      audioRecorder.removeRecordBackListener();
      const result = await audioRecorder.stopRecorder();
      const durationMs = Date.now() - recordStartRef.current;
      if (send && result && durationMs >= 500 && onSendFile) {
        onSendFile(
          { uri: result, type: 'audio/x-m4a', name: `voice-note-${Date.now()}.m4a` },
          'voice',
          durationMs,
        );
      }
    } catch {
      // discard
    }
  };

  const canSend = text.trim().length > 0 && !disabled;
  const recordSecs = Math.floor(recordMs / 1000);
  const recordLabel = `${Math.floor(recordSecs / 60)}:${`${recordSecs % 60}`.padStart(2, '0')}`;

  /* ---------- Recording UI ---------- */
  if (recording) {
    return (
      <View className="flex-row items-center px-3 py-2" style={{ backgroundColor: '#f4f4f5' }}>
        <Pressable
          onPress={() => void stopRecording(false)}
          className="rounded-full items-center justify-center mr-3"
          style={{ width: 42, height: 42, backgroundColor: '#fee2e2' }}
          hitSlop={6}
        >
          <X size={20} color="#dc2626" />
        </Pressable>
        <View className="flex-1 flex-row items-center rounded-3xl px-4" style={{ backgroundColor: '#ffffff', minHeight: 42 }}>
          <View className="rounded-full mr-2" style={{ width: 9, height: 9, backgroundColor: '#dc2626' }} />
          <Text className="text-[15px] font-semibold" style={{ color: '#18181b' }}>{recordLabel}</Text>
          <Text className="text-xs ml-3" style={{ color: '#a1a1aa' }}>
            {t('communication.chat.recordingHint')}
          </Text>
        </View>
        <Pressable
          onPress={() => void stopRecording(true)}
          className="rounded-full items-center justify-center ml-3"
          style={{ width: 42, height: 42, backgroundColor: VIOLET }}
          hitSlop={6}
        >
          <Send size={18} color="#fff" style={{ marginLeft: 2 }} />
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-row items-end px-2 py-2" style={{ backgroundColor: '#f4f4f5' }}>
      <View
        className="flex-1 flex-row items-end rounded-3xl px-1.5 mr-2"
        style={{ backgroundColor: '#ffffff', minHeight: 42 }}
      >
        <Pressable onPress={() => setAttachOpen(true)} hitSlop={8} className="items-center justify-center" style={{ width: 36, height: 42 }}>
          <Paperclip size={20} color="#71717a" />
        </Pressable>
        <TextInput
          value={text}
          onChangeText={handleChange}
          placeholder={placeholder ?? 'Message'}
          placeholderTextColor="#a1a1aa"
          multiline
          className="flex-1 text-[15px] py-2.5 px-1"
          style={{ maxHeight: 120, color: '#18181b' }}
        />
      </View>

      {canSend ? (
        <Pressable
          onPress={handleSend}
          className="rounded-full items-center justify-center"
          style={{ width: 42, height: 42, backgroundColor: VIOLET }}
        >
          {disabled ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Send size={18} color="#fff" style={{ marginLeft: 2 }} />
          )}
        </Pressable>
      ) : (
        <Pressable
          onPressIn={() => void startRecording()}
          onPressOut={() => void stopRecording(true)}
          className="rounded-full items-center justify-center"
          style={{ width: 42, height: 42, backgroundColor: VIOLET }}
        >
          <Mic size={19} color="#fff" />
        </Pressable>
      )}

      {/* Attachment source sheet */}
      <Modal visible={attachOpen} transparent animationType="fade" onRequestClose={() => setAttachOpen(false)}>
        <Pressable className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={() => setAttachOpen(false)}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View className="mx-3 mb-8 rounded-2xl overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
              {([
                { key: 'camera', icon: Camera, label: t('communication.chat.attachCamera'), action: handlePickCamera },
                { key: 'gallery', icon: ImageIcon, label: t('communication.chat.attachGallery'), action: handlePickGallery },
                { key: 'document', icon: FileText, label: t('communication.chat.attachDocument'), action: handlePickDocument },
              ] as const).map(({ key, icon: RowIcon, label, action }, index) => (
                <Pressable
                  key={key}
                  className="flex-row items-center px-4 py-3.5"
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? '#f4f4f5' : '#ffffff',
                    borderTopWidth: index > 0 ? 0.5 : 0,
                    borderTopColor: '#e4e4e7',
                  })}
                  onPress={() => void action()}
                >
                  <View
                    className="rounded-full items-center justify-center mr-3"
                    style={{ width: 36, height: 36, backgroundColor: 'rgba(124,58,237,0.1)' }}
                  >
                    <RowIcon size={17} color={VIOLET} />
                  </View>
                  <Text className="text-[16px]" style={{ color: '#18181b' }}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
