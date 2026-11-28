import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Image, Modal, ActivityIndicator, Linking } from 'react-native';
import ImageViewing from 'react-native-image-viewing';
import { FileText, FileSpreadsheet, File as FileIcon, X, Download } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { formatFileSize, isPdfMime, pdfSizeLabel } from '../../lib/attachments';
import { VoiceNotePlayer } from './voice-note-player';
import type { Message } from '../../types/message.types';

interface MessageAttachmentViewProps {
  message: Message;
  isMine: boolean;
  onFirstPlay?: () => void;
}

/**
 * Lazy-loaded PDF renderer — `react-native-pdf` pulls in react-native-blob-util
 * at require time, which crashes if the native module isn't in the binary yet.
 * Requiring it here means only the PDF viewer is affected, never the chat list.
 */
function PdfViewer({ uri }: { uri: string }) {
  const [PdfComponent, setPdfComponent] = useState<React.ComponentType<{
    source: { uri: string; cache: boolean };
    style: object;
    trustAllCerts: boolean;
  }> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const mod = require('react-native-pdf');
      setPdfComponent(() => mod.default ?? mod);
    } catch {
      setFailed(true);
    }
  }, []);

  if (failed) {
    return (
      <View className="flex-1 items-center justify-center">
        <Text className="text-white">PDF viewer unavailable — rebuild the app</Text>
      </View>
    );
  }
  if (!PdfComponent) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator color="#fff" size="large" />
      </View>
    );
  }
  return (
    <PdfComponent
      source={{ uri, cache: true }}
      style={{ flex: 1, backgroundColor: '#18181b' }}
      trustAllCerts={false}
    />
  );
}

function LoadingPlaceholder({ kind }: { kind: string }) {
  return (
    <View
      className="rounded-xl items-center justify-center mb-1"
      style={{ width: 208, height: kind === 'image' ? 160 : 72, backgroundColor: 'rgba(124,58,237,0.1)' }}
    >
      <ActivityIndicator color="#7C3AED" />
    </View>
  );
}

export function MessageAttachmentView({ message, isMine, onFirstPlay }: MessageAttachmentViewProps) {
  const { t } = useTranslation();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  const attachment = message.attachment;
  const type = message.type;

  if (message.attachment_loading && !attachment?.url) {
    return <LoadingPlaceholder kind={message.attachment_loading} />;
  }
  if (!attachment || (!attachment.url && !message.local_uri)) {
    return null;
  }

  const uri = attachment.url || message.local_uri || '';
  const inkColor = isMine ? '#ffffff' : '#18181b';
  const subColor = isMine ? 'rgba(255,255,255,0.75)' : '#71717a';

  /* ---------- Image ---------- */
  if (type === 'image') {
    const thumb = attachment.cover_url || uri;
    return (
      <>
        <Pressable onPress={() => attachment.url && setLightboxOpen(true)} className="mb-1">
          <Image
            source={{ uri: thumb }}
            style={{ width: 220, height: 170, borderRadius: 12, backgroundColor: 'rgba(124,58,237,0.08)' }}
            resizeMode="cover"
          />
        </Pressable>
        <Modal visible={lightboxOpen} transparent onRequestClose={() => setLightboxOpen(false)}>
          <ImageViewing
            images={[{ uri: attachment.url }]}
            imageIndex={0}
            visible={lightboxOpen}
            onRequestClose={() => setLightboxOpen(false)}
            swipeToCloseEnabled
            doubleTapToZoomEnabled
          />
        </Modal>
      </>
    );
  }

  /* ---------- Voice ---------- */
  if (type === 'voice') {
    const played = (message.read_by ?? []).some((r) => r.played_at);
    return (
      <VoiceNotePlayer
        messageId={message.id}
        url={attachment.url}
        durationMs={attachment.duration_ms ?? 0}
        isMine={isMine}
        played={played}
        onFirstPlay={onFirstPlay}
      />
    );
  }

  /* ---------- PDF ---------- */
  if (isPdfMime(attachment.mime)) {
    return (
      <>
        <Pressable
          onPress={() => attachment.url && setPdfOpen(true)}
          className="rounded-xl overflow-hidden mb-1"
          style={{
            width: 220,
            backgroundColor: isMine ? 'rgba(255,255,255,0.14)' : '#f5f3ff',
            borderWidth: 1,
            borderColor: isMine ? 'rgba(255,255,255,0.25)' : '#ede9fe',
          }}
        >
          {attachment.cover_url ? (
            <Image
              source={{ uri: attachment.cover_url }}
              style={{ width: 220, height: 120 }}
              resizeMode="cover"
            />
          ) : (
            <View className="items-center justify-center" style={{ height: 90 }}>
              <FileText size={34} color={isMine ? '#fff' : '#7C3AED'} />
            </View>
          )}
          <View className="px-2.5 py-2 flex-row items-center">
            <View className="flex-1 mr-2">
              <Text className="text-[13px] font-semibold" numberOfLines={1} style={{ color: inkColor }}>
                {attachment.name}
              </Text>
              <Text className="text-[11px] mt-0.5" style={{ color: subColor }}>
                PDF{pdfSizeLabel(attachment.size, attachment.original_size) ? ` • ${pdfSizeLabel(attachment.size, attachment.original_size)}` : ''}
              </Text>
            </View>
            <FileText size={16} color={isMine ? 'rgba(255,255,255,0.8)' : '#7C3AED'} />
          </View>
        </Pressable>

        <Modal visible={pdfOpen} animationType="slide" onRequestClose={() => setPdfOpen(false)}>
          <View className="flex-1" style={{ backgroundColor: '#18181b' }}>
            <View className="flex-row items-center justify-between px-4" style={{ paddingTop: 54, paddingBottom: 10 }}>
              <Text className="text-white font-semibold flex-1 mr-3" numberOfLines={1}>
                {attachment.name}
              </Text>
              <Pressable onPress={() => setPdfOpen(false)} hitSlop={8} className="p-1">
                <X size={22} color="#fff" />
              </Pressable>
            </View>
            {pdfOpen ? <PdfViewer uri={attachment.url} /> : null}
          </View>
        </Modal>
      </>
    );
  }

  /* ---------- Other files ---------- */
  const isSheet = /excel|spreadsheet|xls/.test(attachment.mime);
  const Icon = isSheet ? FileSpreadsheet : attachment.mime.startsWith('text/') ? FileText : FileIcon;
  return (
    <Pressable
      onPress={() => attachment.url && Linking.openURL(attachment.url).catch(() => undefined)}
      className="flex-row items-center rounded-xl px-2.5 py-2 mb-1"
      style={{
        minWidth: 190,
        backgroundColor: isMine ? 'rgba(255,255,255,0.14)' : '#f5f3ff',
        borderWidth: 1,
        borderColor: isMine ? 'rgba(255,255,255,0.25)' : '#ede9fe',
      }}
    >
      <View
        className="rounded-lg items-center justify-center mr-2.5"
        style={{ width: 38, height: 38, backgroundColor: isMine ? 'rgba(255,255,255,0.2)' : 'rgba(124,58,237,0.12)' }}
      >
        <Icon size={18} color={isMine ? '#fff' : '#7C3AED'} />
      </View>
      <View className="flex-1 mr-2">
        <Text className="text-[13px] font-semibold" numberOfLines={1} style={{ color: inkColor }}>
          {attachment.name}
        </Text>
        {attachment.size > 0 ? (
          <Text className="text-[11px] mt-0.5" style={{ color: subColor }}>
            {formatFileSize(attachment.size)}
          </Text>
        ) : null}
      </View>
      <Download size={15} color={isMine ? 'rgba(255,255,255,0.8)' : '#7C3AED'} />
    </Pressable>
  );
}
