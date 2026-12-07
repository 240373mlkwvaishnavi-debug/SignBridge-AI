import { buildSignSequence } from '@/data/signDictionary';
import { translationService as dbTranslationService } from '@/services/translationService';
import { SignLanguageCode, SignSequenceItem, SpokenLanguageCode } from '@/types';

export interface TranslateTextRequest {
  text: string;
  signLanguage: SignLanguageCode;
  spokenLanguage: SpokenLanguageCode;
}

export interface TranslateTextResponse {
  sequence: SignSequenceItem[];
  glossSummary: string;
}

export const translationService = {
  ...dbTranslationService,

  async translateTextToSign(payload: TranslateTextRequest): Promise<TranslateTextResponse> {
    const sequence = buildSignSequence(payload.text, payload.signLanguage);
    return {
      sequence,
      glossSummary: sequence.map((s) => s.gloss).join(' · '),
    };
  },
};
