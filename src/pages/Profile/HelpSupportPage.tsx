import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, BookOpen, HelpCircle, Mail, MessageSquare } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { FAQ_ITEMS } from '@/data/mockData';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { feedbackService } from '@/services/feedbackService';
import { DbFeedback } from '@/types';
import { formatDateTime } from '@/utils/cn';

type HelpTab = 'faq' | 'contact' | 'report' | 'about' | 'privacy' | 'terms';

export const HelpSupportPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as HelpTab) || 'faq';
  const [activeTab, setActiveTab] = useState<HelpTab>(initialTab);

  const { addToast } = useAppStore();
  const { authUser } = useAuth();

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errorSign, setErrorSign] = useState('');
  const [errorDetails, setErrorDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [myFeedback, setMyFeedback] = useState<DbFeedback[]>([]);

  const loadMyFeedback = useCallback(async () => {
    if (!authUser) return;
    try {
      const list = await feedbackService.fetchMyFeedback(20);
      setMyFeedback(list);
    } catch (err) {
      addToast({
        title: 'Could not load your feedback',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  }, [addToast, authUser]);

  useEffect(() => {
    void loadMyFeedback();
  }, [loadMyFeedback]);

  const selectTab = (tab: HelpTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      addToast({
        title: 'Sign in required',
        description: 'Please sign in so we can attach feedback to your account in InsForge.',
        variant: 'info',
      });
      return;
    }

    setSubmitting(true);
    try {
      await feedbackService.submitFeedback({
        userId: authUser.id,
        feedbackType: 'feature_feedback',
        message: `[${subject.trim()}] ${message.trim()}`,
      });
      addToast({
        title: 'Feedback submitted',
        description: 'Saved in InsForge feedback table.',
        variant: 'success',
      });
      setSubject('');
      setMessage('');
      await loadMyFeedback();
    } catch (err) {
      addToast({
        title: 'Could not submit feedback',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleErrorReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      addToast({
        title: 'Sign in required',
        description: 'Please sign in to submit a recognition error report.',
        variant: 'info',
      });
      return;
    }

    setSubmitting(true);
    try {
      await feedbackService.submitFeedback({
        userId: authUser.id,
        feedbackType: 'recognition_error',
        rating: 'incorrect',
        message: `Affected Sign: ${errorSign.trim()} — ${errorDetails.trim()}`,
      });
      addToast({
        title: 'Recognition error reported',
        description: 'Saved in InsForge for review.',
        variant: 'success',
      });
      setErrorSign('');
      setErrorDetails('');
      await loadMyFeedback();
    } catch (err) {
      addToast({
        title: 'Could not submit report',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout title="Help & Support">
      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['faq', 'FAQ', HelpCircle],
              ['contact', 'Contact & Feedback', Mail],
              ['report', 'Report Recognition Error', AlertTriangle],
              ['about', 'About Project', BookOpen],
              ['privacy', 'Privacy Policy', MessageSquare],
              ['terms', 'Terms & Conditions', MessageSquare],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => selectTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'faq' && (
          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <div key={item.q} className="sb-card p-5 space-y-1.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{item.q}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="grid gap-6 lg:grid-cols-2 items-start">
            <div className="sb-card p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Contact & Product Feedback
              </h2>
              <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                <div>
                  <label htmlFor="help-subject" className="block text-xs font-semibold mb-1">
                    Topic / Subject
                  </label>
                  <input
                    id="help-subject"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Feature suggestion or support question"
                    className="sb-input"
                  />
                </div>
                <div>
                  <label htmlFor="help-message" className="block text-xs font-semibold mb-1">
                    Details
                  </label>
                  <textarea
                    id="help-message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your feedback or question..."
                    className="sb-input resize-none"
                  />
                </div>
                <button type="submit" disabled={submitting} className="sb-btn-primary">
                  {submitting ? 'Submitting...' : 'Send Feedback'}
                </button>
              </form>
            </div>

            {authUser && (
              <div className="sb-card p-6 space-y-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Your Recent Feedback Status
                </h3>
                {myFeedback.length === 0 ? (
                  <p className="text-xs text-slate-400">No feedback submitted yet.</p>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {myFeedback.map((fb) => (
                      <div
                        key={fb.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#2563EB]">{fb.feedback_type}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              fb.status === 'reviewed'
                                ? 'bg-emerald-50 text-[#16A34A]'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {fb.status}
                          </span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-200">{fb.message}</p>
                        <p className="text-[10px] text-slate-400">{formatDateTime(fb.created_at)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'report' && (
          <div className="sb-card p-6 space-y-4 max-w-2xl">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Report a Recognition Error
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Flag mismatches or regional sign variants directly to the InsForge feedback database.
            </p>
            <form onSubmit={handleErrorReportSubmit} className="space-y-3">
              <div>
                <label htmlFor="err-sign" className="block text-xs font-semibold mb-1">
                  Sign / Phrase Affected
                </label>
                <input
                  id="err-sign"
                  required
                  value={errorSign}
                  onChange={(e) => setErrorSign(e.target.value)}
                  placeholder='e.g. ISL "WATER" vs "PLEASE"'
                  className="sb-input"
                />
              </div>
              <div>
                <label htmlFor="err-details" className="block text-xs font-semibold mb-1">
                  What happened?
                </label>
                <textarea
                  id="err-details"
                  required
                  rows={4}
                  value={errorDetails}
                  onChange={(e) => setErrorDetails(e.target.value)}
                  placeholder="Describe the expected gloss or recognition output..."
                  className="sb-input resize-none"
                />
              </div>
              <button type="submit" disabled={submitting} className="sb-btn-primary">
                {submitting ? 'Submitting...' : 'Submit Error Report'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="sb-card p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              About SignBridge AI
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              SignBridge AI is a two-way accessible communication platform built with React, TypeScript, and InsForge PostgreSQL, Auth, and Storage. It separates Indian Sign Language (ISL), American Sign Language (ASL), and British Sign Language (BSL) while exposing modular slots for future MediaPipe/TensorFlow.js gesture recognition models.
            </p>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="sb-card p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Privacy Policy</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              User profiles, translation logs, favorites, and private voice recordings are isolated per authenticated user via PostgreSQL Row Level Security (RLS). Camera streams remain strictly local in the browser unless connected to an authorized ML endpoint.
            </p>
          </div>
        )}

        {activeTab === 'terms' && (
          <div className="sb-card p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Terms & Conditions
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              SignBridge AI provides accessible translation workspaces and educational sign references. Simulated camera recognition in Demo Mode should not be treated as a certified medical or legal interpreting service.
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
};
