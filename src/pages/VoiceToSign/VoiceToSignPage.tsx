import React, { useState } from 'react';
import { CloudUpload, Languages, Play, Trash2 } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { MicrophoneRecorder } from '@/components/translation/MicrophoneRecorder';
import { SignOutputPanel } from '@/components/translation/SignOutputPanel';
import { translationService } from '@/services/api';
import { favoritesService } from '@/services/favoritesService';
import { DbTranslationFile, SignSequenceItem } from '@/types';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';

export const VoiceToSignPage: React.FC = () => {
  const {
    signLanguage,
    setSignLanguage,
    spokenLanguage,
    setSpokenLanguage,
    addToast,
  } = useAppStore();
  const { authUser } = useAuth();

  const [transcript, setTranscript] = useState('');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [sequence, setSequence] = useState<SignSequenceItem[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [lastRecordId, setLastRecordId] = useState<string | undefined>();
  const [savedAudioFile, setSavedAudioFile] = useState<DbTranslationFile | null>(null);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);

  const handleTranslate = async () => {
    const clean = transcript.trim();
    if (!clean) {
      addToast({
        title: 'No speech transcript yet',
        description: 'Record with your microphone or type/select a sample phrase first.',
        variant: 'warning',
      });
      return;
    }

    setIsTranslating(true);
    try {
      const res = await translationService.translateTextToSign({
        text: clean,
        signLanguage,
        spokenLanguage,
      });
      setSequence(res.sequence);

      if (authUser) {
        const saved = await translationService.createTranslation({
          userId: authUser.id,
          translationType: 'voice_to_sign',
          sourceText: clean,
          translatedText: `${res.glossSummary} (${signLanguage} · ${res.sequence.length} signs)`,
          sourceLanguage: spokenLanguage,
          targetLanguage: signLanguage,
          status: 'completed',
          metadata: { glosses: res.sequence.map((s) => s.gloss) },
        });
        setLastRecordId(saved.id);
        setSavedAudioFile(null);
        setPlaybackUrl(null);
      }
    } catch (err) {
      addToast({
        title: 'Could not save voice translation',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setIsTranslating(false);
    }
  };

  const handleUploadRecording = async () => {
    if (!authUser) {
      addToast({ title: 'Sign in to save recordings privately', variant: 'info' });
      return;
    }
    if (!recordedBlob) {
      addToast({ title: 'Record audio first before uploading', variant: 'warning' });
      return;
    }
    setUploadingAudio(true);
    try {
      let targetTranslationId = lastRecordId;
      if (!targetTranslationId) {
        const created = await translationService.createTranslation({
          userId: authUser.id,
          translationType: 'voice_to_sign',
          sourceText: transcript.trim() || '(Voice recording)',
          translatedText: `${signLanguage} Voice Recording`,
          sourceLanguage: spokenLanguage,
          targetLanguage: signLanguage,
          status: 'completed',
        });
        targetTranslationId = created.id;
        setLastRecordId(created.id);
      }

      const fileRow = await translationService.uploadVoiceRecording({
        userId: authUser.id,
        translationId: targetTranslationId,
        blob: recordedBlob,
      });
      setSavedAudioFile(fileRow);
      const signed = await translationService.getSignedFileUrl(
        fileRow.bucket_name,
        fileRow.file_path
      );
      setPlaybackUrl(signed);
      addToast({
        title: 'Voice recording saved securely',
        description: 'Stored in private InsForge bucket (voice-recordings).',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Recording upload failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleDeleteSavedAudio = async () => {
    if (!savedAudioFile) return;
    try {
      await translationService.deleteTranslationFile(savedAudioFile);
      setSavedAudioFile(null);
      setPlaybackUrl(null);
      addToast({ title: 'Saved recording deleted', variant: 'info' });
    } catch (err) {
      addToast({
        title: 'Failed to delete recording',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleSaveFavorite = async () => {
    if (!authUser || !lastRecordId) {
      addToast({
        title: authUser ? 'Translate speech first' : 'Sign in to save favorites',
        variant: 'info',
      });
      return;
    }
    try {
      await favoritesService.addFavorite(authUser.id, lastRecordId);
      addToast({ title: 'Saved translation to favorites', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Failed to save favorite',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  return (
    <AppLayout title="Voice to Sign Language">
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <div className="sb-card p-5 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Voice Capture & Speech Transcription
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Speak clearly using Web Speech API, edit the recognized text if needed, and translate to {signLanguage}.
            </p>
          </div>

          <LanguageSelector
            signLanguage={signLanguage}
            onSignLanguageChange={setSignLanguage}
            spokenLanguage={spokenLanguage}
            onSpokenLanguageChange={setSpokenLanguage}
          />

          <MicrophoneRecorder
            spokenLanguage={spokenLanguage}
            transcript={transcript}
            onTranscriptChange={setTranscript}
            onAudioRecorded={setRecordedBlob}
          />

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="voice-transcript-editor"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Recognized Text (Editable)
              </label>
              {transcript && (
                <button
                  type="button"
                  onClick={() => {
                    setTranscript('');
                    setSequence([]);
                    setLastRecordId(undefined);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-[#DC2626]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
            <textarea
              id="voice-transcript-editor"
              rows={4}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Your spoken words will appear here. You can also edit before translating..."
              className="sb-input resize-none"
            />
          </div>

          <button
            type="button"
            onClick={handleTranslate}
            disabled={!transcript.trim() || isTranslating}
            className="sb-btn-primary w-full py-3"
          >
            <Languages className="h-4 w-4" />
            {isTranslating ? 'Translating...' : `Translate Speech to ${signLanguage}`}
          </button>

          {/* Optional Explicit Private Audio Save */}
          {recordedBlob && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Recorded Audio Ready ({Math.round(recordedBlob.size / 1024)} KB)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Recordings are only uploaded to private storage when you explicitly choose to save them.
                  </p>
                </div>
                {!savedAudioFile && (
                  <button
                    type="button"
                    onClick={handleUploadRecording}
                    disabled={uploadingAudio || !authUser}
                    className="sb-btn-secondary text-xs py-2"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    {uploadingAudio ? 'Saving...' : 'Save Recording'}
                  </button>
                )}
              </div>

              {playbackUrl && savedAudioFile && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#16A34A]">
                    <Play className="h-3.5 w-3.5" />
                    <span>Saved privately</span>
                  </div>
                  <audio controls src={playbackUrl} className="h-8 max-w-xs" />
                  <button
                    type="button"
                    onClick={handleDeleteSavedAudio}
                    className="text-xs font-semibold text-[#DC2626] hover:underline"
                  >
                    Delete Recording
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <SignOutputPanel
          sequence={sequence}
          isLoading={isTranslating}
          lastTranslationId={lastRecordId}
          onSaveTranslation={handleSaveFavorite}
        />
      </div>
    </AppLayout>
  );
};
