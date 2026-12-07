import { insforge, normalizeErrorMessage } from '@/lib/insforge';
import { DbFavorite } from '@/types';

export const favoritesService = {
  async fetchFavorites(limit = 50): Promise<DbFavorite[]> {
    const { data, error } = await insforge.database
      .from('favorites')
      .select(
        'id, user_id, translation_id, created_at, translations(id, user_id, translation_type, source_text, translated_text, source_language, target_language, status, confidence_score, metadata, created_at)'
      )
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(normalizeErrorMessage(error, 'Failed to load favorites.'));
    return ((data as unknown as DbFavorite[]) || []).map((row) => ({
      ...row,
      translations: Array.isArray(row.translations)
        ? row.translations[0] ?? null
        : row.translations ?? null,
    }));
  },

  async addFavorite(userId: string, translationId: string): Promise<DbFavorite> {
    const { data: existing } = await insforge.database
      .from('favorites')
      .select('id, user_id, translation_id, created_at')
      .eq('user_id', userId)
      .eq('translation_id', translationId)
      .maybeSingle();

    if (existing) {
      return existing as DbFavorite;
    }

    const { data, error } = await insforge.database
      .from('favorites')
      .insert([{ user_id: userId, translation_id: translationId }])
      .select()
      .single();

    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Could not save to favorites.'));
    }
    return data as DbFavorite;
  },

  async removeFavoriteByTranslation(userId: string, translationId: string): Promise<void> {
    const { error } = await insforge.database
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('translation_id', translationId);

    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Could not remove favorite.'));
    }
  },

  async removeFavoriteById(favoriteId: string): Promise<void> {
    const { error } = await insforge.database.from('favorites').delete().eq('id', favoriteId);
    if (error) {
      throw new Error(normalizeErrorMessage(error, 'Could not remove favorite.'));
    }
  },
};
