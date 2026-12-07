import { buildSignSequence } from '@/data/signDictionary';
import { insforge, normalizeErrorMessage } from '@/lib/insforge';
import {
  DbTranslation,
  DbTranslationFile,
  DbTranslationType,
  SignLanguageCode,
  SignSequenceItem,
  SpokenLanguageCode,
} from '@/types';

const ALLOWED_AUDIO_TYPES = [
  'audio/webm',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
];
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB

export interface TranslateTextPayload {
  text: string;
  signLanguage: SignLanguageCode;
  spokenLanguage: SpokenLanguageCode;
}

export const translationService = {
  /**
   * Uses the local linguistic gloss builder to generate sign sequences.
   * When an external ML sign translation API is added in the future, it plugs in here.
   */
  async generateSignSequence(payload: TranslateTextPayload): Promise<{
    sequence: SignSequenceItem[];
    glossSummary: string;
  }> {
    const sequence = buildSignSequence(payload.text, payload.signLanguage);
    return {
      sequence,
      glossSummary: sequence.map((s) => s.gloss).join(' · '),
    };
  },

  async createTranslation(params: {
    userId: string;
    translationType: DbTranslationType;
    sourceText: string;
    translatedText: string;
    sourceLanguage: string;
    targetLanguage: string;
    status?: string;
    confidenceScore?: number | null;
    metadata?: Record<string, unknown>;
  }): Promise<DbTranslation> {
    const { data, error } = await insforge.database
      .from('translations')
      .insert([
        {
          user_id: params.userId,
          translation_type: params.translationType,
          source_text: params.sourceText,
          translated_text: params.translatedText,
          source_language: params.sourceLanguage,
          target_language: params.targetLanguage,
          status: params.status || 'completed',
          confidence_score: params.confidenceScore ?? null,
          metadata: params.metadata || {},
        },
      ])
      .select()
      .single();

    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Failed to save translation record.'));
    }
    return data as DbTranslation;
  },

  async fetchTranslations(params: {
    page?: number;
    pageSize?: number;
    typeFilter?: 'all' | DbTranslationType;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    sortOrder?: 'newest' | 'oldest';
  }): Promise<{ rows: DbTranslation[]; total: number }> {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 12;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = insforge.database
      .from('translations')
      .select(
        'id, user_id, translation_type, source_text, translated_text, source_language, target_language, status, confidence_score, metadata, created_at',
        { count: 'exact' }
      );

    if (params.typeFilter && params.typeFilter !== 'all') {
      query = query.eq('translation_type', params.typeFilter);
    }

    if (params.search && params.search.trim()) {
      const q = params.search.trim().replace(/,/g, ' ');
      query = query.or(`source_text.ilike.%${q}%,translated_text.ilike.%${q}%`);
    }

    if (params.dateFrom) {
      query = query.gte('created_at', `${params.dateFrom}T00:00:00.000Z`);
    }
    if (params.dateTo) {
      query = query.lte('created_at', `${params.dateTo}T23:59:59.999Z`);
    }

    query = query
      .order('created_at', { ascending: params.sortOrder === 'oldest' })
      .order('id', { ascending: false })
      .range(from, to);

    const { data, error, count } = await query;
    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Failed to load translation history.'));
    }
    return {
      rows: (data as DbTranslation[]) || [],
      total: count ?? 0,
    };
  },

  async fetchTranslationCounts(): Promise<{
    total: number;
    textToSign: number;
    voiceToSign: number;
    signToTextOrVoice: number;
  }> {
    const [allRes, textRes, voiceRes, signTextRes, signVoiceRes] = await Promise.all([
      insforge.database.from('translations').select('id', { count: 'exact', head: true }),
      insforge.database
        .from('translations')
        .select('id', { count: 'exact', head: true })
        .eq('translation_type', 'text_to_sign'),
      insforge.database
        .from('translations')
        .select('id', { count: 'exact', head: true })
        .eq('translation_type', 'voice_to_sign'),
      insforge.database
        .from('translations')
        .select('id', { count: 'exact', head: true })
        .eq('translation_type', 'sign_to_text'),
      insforge.database
        .from('translations')
        .select('id', { count: 'exact', head: true })
        .eq('translation_type', 'sign_to_voice'),
    ]);

    const failedResult = [allRes, textRes, voiceRes, signTextRes, signVoiceRes].find(
      (result) => result.error
    );
    if (failedResult?.error) {
      throw new Error(
        normalizeErrorMessage(failedResult.error, 'Failed to load translation counts.')
      );
    }

    return {
      total: allRes.count ?? 0,
      textToSign: textRes.count ?? 0,
      voiceToSign: voiceRes.count ?? 0,
      signToTextOrVoice: (signTextRes.count ?? 0) + (signVoiceRes.count ?? 0),
    };
  },

  async deleteTranslation(id: string): Promise<void> {
    const { error } = await insforge.database.from('translations').delete().eq('id', id);
    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Failed to delete translation.'));
    }
  },

  async uploadVoiceRecording(params: {
    userId: string;
    translationId: string;
    blob: Blob;
    fileName?: string;
  }): Promise<DbTranslationFile> {
    const mime = params.blob.type || 'audio/webm';
    if (!ALLOWED_AUDIO_TYPES.some((t) => mime.startsWith(t.split('/')[0]))) {
      throw new Error('Unsupported recording audio format.');
    }
    if (params.blob.size > MAX_UPLOAD_BYTES) {
      throw new Error('Recording exceeds 20 MB upload limit.');
    }

    const safeName = params.fileName || `voice-${Date.now()}.webm`;
    const objectKey = `${params.userId}/${params.translationId}/${safeName}`;

    const { data: uploaded, error: uploadErr } = await insforge.storage
      .from('voice-recordings')
      .upload(objectKey, params.blob);

    if (uploadErr || !uploaded) {
      throw new Error(normalizeErrorMessage(uploadErr, 'Failed to upload voice recording.'));
    }

    const { data: fileRow, error: dbErr } = await insforge.database
      .from('translation_files')
      .insert([
        {
          user_id: params.userId,
          translation_id: params.translationId,
          bucket_name: 'voice-recordings',
          file_name: safeName,
          file_path: uploaded.key,
          file_type: mime,
          file_size: params.blob.size,
        },
      ])
      .select()
      .single();

    if (dbErr) {
      await insforge.storage.from('voice-recordings').remove(uploaded.key).catch(() => undefined);
      throw new Error(normalizeErrorMessage(dbErr, 'Failed to link recording metadata.'));
    }

    return fileRow as DbTranslationFile;
  },

  async fetchFilesForTranslation(translationId: string): Promise<DbTranslationFile[]> {
    const { data, error } = await insforge.database
      .from('translation_files')
      .select('id, user_id, translation_id, bucket_name, file_name, file_path, file_type, file_size, created_at')
      .eq('translation_id', translationId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to fetch translation files.'));
    return (data as DbTranslationFile[]) || [];
  },

  async getSignedFileUrl(bucketName: string, fileKey: string): Promise<string> {
    const { data, error } = await insforge.storage
      .from(bucketName)
      .createSignedUrl(fileKey, 3600);
    if (error || !data?.signedUrl) {
      throw new Error(normalizeErrorMessage(error, 'Could not generate secure file link.'));
    }
    return data.signedUrl;
  },

  async deleteTranslationFile(file: DbTranslationFile): Promise<void> {
    const { error: storageErr } = await insforge.storage
      .from(file.bucket_name)
      .remove(file.file_path);
    if (storageErr) {
      throw new Error(normalizeErrorMessage(storageErr, 'Could not delete file from storage.'));
    }
    const { error: dbErr } = await insforge.database
      .from('translation_files')
      .delete()
      .eq('id', file.id);
    if (dbErr) {
      throw new Error(normalizeErrorMessage(dbErr, 'Could not remove file record.'));
    }
  },
};
