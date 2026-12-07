import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertOctagon,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Edit3,
  FileWarning,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { SkeletonCard } from '@/components/common/LoadingSpinner';
import {
  AdminDashboardStats,
  DbEmergencyPhrase,
  DbFeedback,
  DbLearningCategory,
  DbLearningSign,
  DbProfile,
  SignLanguageCode,
} from '@/types';
import { useAppStore } from '@/context/useAppStore';
import { adminService } from '@/services/adminService';
import { learningService } from '@/services/learningService';
import { formatDateTime } from '@/utils/cn';

type AdminTab =
  | 'overview'
  | 'users'
  | 'stats'
  | 'content'
  | 'emergency'
  | 'feedback'
  | 'reports'
  | 'settings';

export const AdminDashboardPage: React.FC = () => {
  const { addToast } = useAppStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [users, setUsers] = useState<DbProfile[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [categories, setCategories] = useState<DbLearningCategory[]>([]);
  const [signs, setSigns] = useState<DbLearningSign[]>([]);
  const [emergencyList, setEmergencyList] = useState<DbEmergencyPhrase[]>([]);
  const [feedbackList, setFeedbackList] = useState<DbFeedback[]>([]);

  // Category creation state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catLang, setCatLang] = useState<SignLanguageCode>('ISL');

  // Sign creation/edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [signName, setSignName] = useState('');
  const [signMeaning, setSignMeaning] = useState('');
  const [signCategoryId, setSignCategoryId] = useState('');
  const [signLang, setSignLang] = useState<SignLanguageCode>('ISL');
  const [signDifficulty, setSignDifficulty] = useState<'Beginner' | 'Intermediate' | 'Essential'>('Beginner');
  const [signDesc, setSignDesc] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [savingSign, setSavingSign] = useState(false);

  // Emergency phrase form state
  const [emPhrase, setEmPhrase] = useState('');
  const [emDesc, setEmDesc] = useState('');
  const [emCategory, setEmCategory] = useState('Emergency');
  const [emLang, setEmLang] = useState<SignLanguageCode>('ISL');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [st, usrRows, cats, signRows, fbRows, emRows] = await Promise.all([
        adminService.fetchDashboardStats(),
        adminService.fetchRegisteredUsers(userSearch),
        learningService.fetchCategories(),
        learningService.fetchSigns(),
        adminService.fetchAllFeedback(),
        learningService.fetchEmergencyPhrases(),
      ]);
      setStats(st);
      setUsers(usrRows);
      setCategories(cats);
      if (cats.length > 0 && !signCategoryId) {
        setSignCategoryId(cats[0].id);
      }
      setSigns(signRows);
      setFeedbackList(fbRows);
      setEmergencyList(emRows);
    } catch (err) {
      addToast({
        title: 'Admin load failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [userSearch, addToast]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      const created = await adminService.createCategory({
        name: catName.trim(),
        description: catDesc.trim(),
        sign_language: catLang,
      });
      setCategories((prev) => [...prev, created]);
      setCatName('');
      setCatDesc('');
      addToast({ title: 'Learning category created', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Category creation failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleSaveSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signName.trim() || !signMeaning.trim()) return;
    setSavingSign(true);
    try {
      let uploadedImage: { url: string; key: string } | null = null;
      let uploadedVideo: { url: string; key: string } | null = null;

      if (mediaFile) {
        const res = await adminService.uploadSignMedia(mediaFile);
        if (res.mediaType === 'video') {
          uploadedVideo = { url: res.url, key: res.key };
        } else {
          uploadedImage = { url: res.url, key: res.key };
        }
      }

      if (editingId) {
        await adminService.updateSign(editingId, {
          category_id: signCategoryId || null,
          sign_name: signName.trim(),
          meaning: signMeaning.trim(),
          description: signDesc.trim(),
          sign_language: signLang,
          difficulty: signDifficulty,
          ...(uploadedImage
            ? { image_url: uploadedImage.url, image_key: uploadedImage.key }
            : {}),
          ...(uploadedVideo
            ? { video_url: uploadedVideo.url, video_key: uploadedVideo.key }
            : {}),
        });
        addToast({ title: 'Sign entry updated in InsForge', variant: 'success' });
        setEditingId(null);
      } else {
        await adminService.createSign({
          category_id: signCategoryId || null,
          sign_name: signName.trim(),
          meaning: signMeaning.trim(),
          description: signDesc.trim(),
          sign_language: signLang,
          difficulty: signDifficulty,
          image_url: uploadedImage?.url || null,
          image_key: uploadedImage?.key || null,
          video_url: uploadedVideo?.url || null,
          video_key: uploadedVideo?.key || null,
        });
        addToast({ title: 'New sign added to catalog', variant: 'success' });
      }

      setSignName('');
      setSignMeaning('');
      setSignDesc('');
      setMediaFile(null);
      await loadAdminData();
    } catch (err) {
      addToast({
        title: 'Failed to save sign',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingSign(false);
    }
  };

  const handleDeleteSign = async (sign: DbLearningSign) => {
    try {
      await adminService.deleteSign(sign);
      setSigns((prev) => prev.filter((s) => s.id !== sign.id));
      addToast({ title: 'Sign deleted', variant: 'info' });
    } catch (err) {
      addToast({
        title: 'Failed to delete sign',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleCreateEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emPhrase.trim()) return;
    try {
      const created = await adminService.createEmergencyPhrase({
        phrase: emPhrase.trim(),
        description: emDesc.trim(),
        category: emCategory,
        sign_language: emLang,
      });
      setEmergencyList((prev) => [...prev, created]);
      setEmPhrase('');
      setEmDesc('');
      addToast({ title: 'Emergency phrase added', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Could not add phrase',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleDeleteEmergency = async (id: string) => {
    try {
      await adminService.deleteEmergencyPhrase(id);
      setEmergencyList((prev) => prev.filter((p) => p.id !== id));
      addToast({ title: 'Emergency phrase removed', variant: 'info' });
    } catch (err) {
      addToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleMarkReviewed = async (id: string) => {
    try {
      await adminService.updateFeedbackStatus(id, 'reviewed');
      setFeedbackList((prev) =>
        prev.map((f) => (f.id === id ? { ...f, status: 'reviewed' } : f))
      );
      addToast({ title: 'Marked feedback as reviewed', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Failed to update status',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const topMode = (() => {
    if (!stats?.type_counts) return '—';
    const entries = Object.entries(stats.type_counts);
    if (entries.length === 0) return 'None yet';
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  })();

  const ADMIN_MENU: Array<{ id: AdminTab; label: string; icon: React.ElementType }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'stats', label: 'Translation Statistics', icon: BarChart3 },
    { id: 'content', label: 'Sign Language Content', icon: BookOpen },
    { id: 'emergency', label: 'Emergency Phrases', icon: AlertOctagon },
    { id: 'feedback', label: 'Feedback', icon: MessageSquare },
    { id: 'reports', label: 'Recognition Reports', icon: FileWarning },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <AppLayout title="Admin Dashboard">
      <div className="space-y-6">
        <div className="rounded-2xl border border-purple-200 dark:border-purple-900/50 bg-purple-50/70 dark:bg-purple-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[#8B5CF6]">
            <Shield className="h-4 w-4" />
            <span>
              InsForge Admin Console — Server-side RLS & SECURITY DEFINER RPC verified.
            </span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-3 sb-card p-3 space-y-1">
            {ADMIN_MENU.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    tab === item.id
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-9 space-y-6">
            {loading ? (
              <SkeletonCard lines={4} />
            ) : (
              <>
                {(tab === 'overview' || tab === 'stats') && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      <DashboardCard
                        title="Registered Users"
                        value={stats?.total_users ?? users.length}
                        subtitle="From public.profiles"
                        icon={Users}
                        accent="purple"
                      />
                      <DashboardCard
                        title="Total Translations"
                        value={stats?.total_translations ?? 0}
                        subtitle="All user sessions"
                        icon={BarChart3}
                        accent="blue"
                      />
                      <DashboardCard
                        title="Open Feedback"
                        value={stats?.open_feedback ?? 0}
                        subtitle="Awaiting review"
                        icon={CheckCircle2}
                        accent="green"
                      />
                      <DashboardCard
                        title="Most-Used Mode"
                        value={topMode}
                        subtitle="Live DB breakdown"
                        icon={BookOpen}
                        accent="cyan"
                      />
                    </div>

                    <div className="sb-card p-5 space-y-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Platform Translation Volume (Last 7 Days)
                      </h3>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={stats?.daily_counts || []}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                            <XAxis dataKey="day" stroke="#64748B" tick={{ fontSize: 12 }} />
                            <YAxis allowDecimals={false} stroke="#64748B" tick={{ fontSize: 12 }} />
                            <Tooltip />
                            <Area
                              type="monotone"
                              dataKey="text"
                              name="Text → Sign"
                              stroke="#2563EB"
                              fill="#2563EB"
                              fillOpacity={0.18}
                            />
                            <Area
                              type="monotone"
                              dataKey="voice"
                              name="Voice → Sign"
                              stroke="#06B6D4"
                              fill="#06B6D4"
                              fillOpacity={0.18}
                            />
                            <Area
                              type="monotone"
                              dataKey="sign"
                              name="Sign → Text/Voice"
                              stroke="#8B5CF6"
                              fill="#8B5CF6"
                              fillOpacity={0.16}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </>
                )}

                {(tab === 'overview' || tab === 'users') && (
                  <div className="sb-card p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Registered Users ({users.length})
                      </h3>
                      <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="search"
                          value={userSearch}
                          onChange={(e) => setUserSearch(e.target.value)}
                          placeholder="Search name or email..."
                          className="sb-input pl-9 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase">
                          <tr>
                            <th className="py-2.5 pr-4">User</th>
                            <th className="py-2.5 pr-4">Type</th>
                            <th className="py-2.5 pr-4">Language</th>
                            <th className="py-2.5 pr-4">Role</th>
                            <th className="py-2.5 text-right">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {users.map((u) => (
                            <tr key={u.id}>
                              <td className="py-3 pr-4">
                                <p className="font-bold text-slate-900 dark:text-white">{u.full_name}</p>
                                <p className="text-slate-400">{u.email}</p>
                              </td>
                              <td className="py-3 pr-4">{u.user_type}</td>
                              <td className="py-3 pr-4 font-bold">{u.preferred_sign_language}</td>
                              <td className="py-3 pr-4">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                    u.role === 'admin'
                                      ? 'bg-purple-100 dark:bg-purple-950/40 text-[#8B5CF6]'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600'
                                  }`}
                                >
                                  {u.role}
                                </span>
                              </td>
                              <td className="py-3 text-right text-slate-400">
                                {formatDateTime(u.created_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {tab === 'content' && (
                  <div className="space-y-5">
                    {/* Add Category */}
                    <div className="sb-card p-5 space-y-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Create Learning Category
                      </h3>
                      <form onSubmit={handleCreateCategory} className="grid gap-3 sm:grid-cols-3">
                        <input
                          required
                          value={catName}
                          onChange={(e) => setCatName(e.target.value)}
                          placeholder="Category Name"
                          className="sb-input"
                        />
                        <select
                          value={catLang}
                          onChange={(e) => setCatLang(e.target.value as SignLanguageCode)}
                          className="sb-input"
                        >
                          <option value="ISL">ISL</option>
                          <option value="ASL">ASL</option>
                          <option value="BSL">BSL</option>
                        </select>
                        <input
                          value={catDesc}
                          onChange={(e) => setCatDesc(e.target.value)}
                          placeholder="Short description"
                          className="sb-input"
                        />
                        <button type="submit" className="sb-btn-secondary sm:col-span-3 justify-self-start">
                          <Plus className="h-4 w-4" />
                          Add Category
                        </button>
                      </form>
                    </div>

                    {/* Add / Edit Sign */}
                    <div className="sb-card p-5 space-y-4">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {editingId ? 'Edit Sign Language Entry' : 'Add New Sign Language Entry'}
                      </h3>
                      <form onSubmit={handleSaveSign} className="grid gap-3 sm:grid-cols-2">
                        <input
                          required
                          value={signName}
                          onChange={(e) => setSignName(e.target.value)}
                          placeholder="Sign Name (e.g. Good Morning)"
                          className="sb-input"
                        />
                        <input
                          required
                          value={signMeaning}
                          onChange={(e) => setSignMeaning(e.target.value)}
                          placeholder="Meaning / Usage"
                          className="sb-input"
                        />
                        <select
                          value={signCategoryId}
                          onChange={(e) => setSignCategoryId(e.target.value)}
                          className="sb-input"
                        >
                          <option value="">Uncategorized</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.sign_language})
                            </option>
                          ))}
                        </select>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={signLang}
                            onChange={(e) => setSignLang(e.target.value as SignLanguageCode)}
                            className="sb-input"
                          >
                            <option value="ISL">ISL</option>
                            <option value="ASL">ASL</option>
                            <option value="BSL">BSL</option>
                          </select>
                          <select
                            value={signDifficulty}
                            onChange={(e) =>
                              setSignDifficulty(
                                e.target.value as 'Beginner' | 'Intermediate' | 'Essential'
                              )
                            }
                            className="sb-input"
                          >
                            <option value="Beginner">Beginner</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Essential">Essential</option>
                          </select>
                        </div>
                        <input
                          value={signDesc}
                          onChange={(e) => setSignDesc(e.target.value)}
                          placeholder="Sign description & hand movement notes"
                          className="sb-input sm:col-span-2"
                        />
                        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
                          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            Upload Sign Image or Video (InsForge Storage):{' '}
                            <input
                              type="file"
                              accept="image/*,video/*"
                              onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                              className="ml-2 text-xs"
                            />
                          </label>
                          <button type="submit" disabled={savingSign} className="sb-btn-primary">
                            <Plus className="h-4 w-4" />
                            {savingSign ? 'Saving...' : editingId ? 'Update Sign' : 'Add Sign'}
                          </button>
                        </div>
                      </form>
                    </div>

                    {/* Catalog */}
                    <div className="sb-card p-5 space-y-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Sign Catalog ({signs.length})
                      </h3>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {signs.map((sign) => (
                          <div
                            key={sign.id}
                            className="py-3 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white">
                                {sign.sign_name}{' '}
                                <span className="text-xs font-semibold text-[#2563EB]">
                                  ({sign.sign_language} · {sign.learning_categories?.name || 'General'})
                                </span>
                              </p>
                              <p className="text-xs text-slate-500">{sign.meaning}</p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(sign.id);
                                  setSignName(sign.sign_name);
                                  setSignMeaning(sign.meaning);
                                  setSignCategoryId(sign.category_id || '');
                                  setSignLang(sign.sign_language);
                                  setSignDifficulty(sign.difficulty);
                                  setSignDesc(sign.description);
                                }}
                                aria-label={`Edit ${sign.sign_name}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#2563EB]"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSign(sign)}
                                aria-label={`Delete ${sign.sign_name}`}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-[#DC2626]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'emergency' && (
                  <div className="space-y-5">
                    <div className="sb-card p-5 space-y-4">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Add Emergency Phrase
                      </h3>
                      <form onSubmit={handleCreateEmergency} className="grid gap-3 sm:grid-cols-2">
                        <input
                          required
                          value={emPhrase}
                          onChange={(e) => setEmPhrase(e.target.value)}
                          placeholder="Emergency phrase"
                          className="sb-input"
                        />
                        <input
                          value={emDesc}
                          onChange={(e) => setEmDesc(e.target.value)}
                          placeholder="Description"
                          className="sb-input"
                        />
                        <input
                          value={emCategory}
                          onChange={(e) => setEmCategory(e.target.value)}
                          placeholder="Category (Emergency / Medical)"
                          className="sb-input"
                        />
                        <select
                          value={emLang}
                          onChange={(e) => setEmLang(e.target.value as SignLanguageCode)}
                          className="sb-input"
                        >
                          <option value="ISL">ISL</option>
                          <option value="ASL">ASL</option>
                          <option value="BSL">BSL</option>
                        </select>
                        <button type="submit" className="sb-btn-primary justify-self-start">
                          <Plus className="h-4 w-4" />
                          Add Emergency Phrase
                        </button>
                      </form>
                    </div>

                    <div className="sb-card p-5 space-y-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Configured Emergency Phrases ({emergencyList.length})
                      </h3>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {emergencyList.map((ep) => (
                          <div key={ep.id} className="py-3 flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white">
                                {ep.phrase}{' '}
                                <span className="text-xs font-semibold text-[#DC2626]">
                                  ({ep.sign_language} · {ep.category})
                                </span>
                              </p>
                              <p className="text-xs text-slate-500">{ep.description}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteEmergency(ep.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:text-[#DC2626]"
                              aria-label="Delete emergency phrase"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {(tab === 'feedback' || tab === 'reports' || tab === 'overview') && (
                  <div className="sb-card p-5 space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {tab === 'reports'
                        ? 'Recognition Error Reports'
                        : 'Feedback & Recognition Error Reports'}
                    </h3>
                    {feedbackList.length === 0 ? (
                      <p className="text-xs text-slate-400">No feedback entries recorded yet.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {feedbackList
                          .filter((f) =>
                            tab === 'reports' ? f.feedback_type === 'recognition_error' : true
                          )
                          .map((fb) => (
                            <div
                              key={fb.id}
                              className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="rounded-md bg-[#2563EB]/10 px-2 py-0.5 font-semibold text-[#2563EB]">
                                    {fb.feedback_type}
                                  </span>
                                  {fb.rating && (
                                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                                      Rating: {fb.rating}
                                    </span>
                                  )}
                                  <span className="text-slate-400">
                                    {formatDateTime(fb.created_at)}
                                  </span>
                                </div>
                                <p className="text-sm text-slate-600 dark:text-slate-300">
                                  {fb.message}
                                </p>
                              </div>
                              {fb.status === 'open' ? (
                                <button
                                  type="button"
                                  onClick={() => handleMarkReviewed(fb.id)}
                                  className="sb-btn-secondary text-xs py-1.5"
                                >
                                  Mark Reviewed
                                </button>
                              ) : (
                                <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-xs font-semibold text-[#16A34A]">
                                  Reviewed
                                </span>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                {tab === 'settings' && (
                  <div className="sb-card p-6 space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      InsForge Backend & Role Security
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Admin role assignments are protected by PostgreSQL triggers (`prevent_profile_role_escalation`) and `public.is_admin()` RLS checks. Promote trusted admin users directly through InsForge SQL or the InsForge Dashboard.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
