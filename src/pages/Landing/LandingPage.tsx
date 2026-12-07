import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Accessibility,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  Globe,
  GraduationCap,
  Hand,
  History,
  Layers,
  MessageSquareText,
  Mic,
  Radio,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { FAQ_ITEMS, SAMPLE_TESTIMONIALS } from '@/data/mockData';
import { SIGN_LANGUAGES, SPOKEN_LANGUAGES } from '@/data/signDictionary';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { feedbackService } from '@/services/feedbackService';

const FEATURES = [
  {
    title: 'Text to Sign',
    desc: 'Convert typed sentences into language-specific sign gloss sequences with adjustable avatar playback speed.',
    icon: MessageSquareText,
    to: '/text-to-sign',
    color: 'text-[#2563EB] bg-[#2563EB]/10',
  },
  {
    title: 'Voice to Sign',
    desc: 'Speak naturally via Web Speech API with live waveform capture, editable transcripts, and instant sign playback.',
    icon: Mic,
    to: '/voice-to-sign',
    color: 'text-[#06B6D4] bg-[#06B6D4]/10',
  },
  {
    title: 'Sign to Text',
    desc: 'Webcam preview designed for MediaPipe & TensorFlow.js gesture recognition with confidence indicators and Demo Mode.',
    icon: Camera,
    to: '/sign-to-text',
    color: 'text-[#8B5CF6] bg-[#8B5CF6]/10',
  },
  {
    title: 'Sign to Voice',
    desc: 'Translate recognized gestures directly into natural browser speech output with selectable voices and speed.',
    icon: Volume2,
    to: '/sign-to-voice',
    color: 'text-[#16A34A] bg-[#16A34A]/10',
  },
  {
    title: 'Real-Time Translation',
    desc: 'Split-screen Live Two-Way Translator connecting speaking/typing and signing participants in one conversation.',
    icon: Radio,
    to: '/live-translator',
    color: 'text-[#2563EB] bg-[#2563EB]/10',
  },
  {
    title: 'Translation History',
    desc: 'Searchable history and saved quick-communication favorites with one-click export and reuse.',
    icon: History,
    to: '/history',
    color: 'text-[#06B6D4] bg-[#06B6D4]/10',
  },
  {
    title: 'Sign Language Learning',
    desc: 'Interactive A–Z alphabet, numbers, medical, emergency, and daily-phrase cards with guided practice mode.',
    icon: GraduationCap,
    to: '/learning',
    color: 'text-[#8B5CF6] bg-[#8B5CF6]/10',
  },
  {
    title: 'Multilingual Support',
    desc: 'Separates ISL, ASL, and BSL grammars alongside English, Hindi, and Marathi text/speech interfaces.',
    icon: Globe,
    to: '/settings',
    color: 'text-[#16A34A] bg-[#16A34A]/10',
  },
];

function AnimatedDemoCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let frame = 0;
    const totalFrames = 28;
    const id = window.setInterval(() => {
      frame += 1;
      setVal(Math.round((target * frame) / totalFrames));
      if (frame >= totalFrames) window.clearInterval(id);
    }, 26);
    return () => window.clearInterval(id);
  }, [target]);
  return (
    <span>
      {val}
      {suffix}
    </span>
  );
}

export const LandingPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const { addToast } = useAppStore();
  const { authUser } = useAuth();

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail.trim() || !contactMessage.trim()) {
      addToast({
        title: 'Please complete both fields',
        description: 'Enter your email and message before sending.',
        variant: 'warning',
      });
      return;
    }

    if (!authUser) {
      addToast({
        title: 'Sign in to send directly, or email support@signbridge.demo',
        description: 'Authenticated messages are saved to InsForge; guests can email support directly.',
        variant: 'info',
      });
      return;
    }

    setContactSubmitting(true);
    try {
      await feedbackService.submitFeedback({
        userId: authUser.id,
        feedbackType: 'contact',
        message: `[${contactEmail.trim()}] ${contactMessage.trim()}`,
      });
      addToast({
        title: 'Inquiry saved',
        description: 'Thank you for reaching out to the SignBridge AI team.',
        variant: 'success',
      });
      setContactEmail('');
      setContactMessage('');
    } catch (err) {
      addToast({
        title: 'Failed to submit inquiry',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    <div id="home" className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120]">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-16 sm:py-24">
          <div className="pointer-events-none absolute inset-x-0 -top-24 h-96 bg-gradient-to-b from-[#2563EB]/10 via-[#06B6D4]/5 to-transparent" />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 space-y-6"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 dark:border-blue-800/70 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-[#2563EB] shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  Accessible AI Communication Platform · ISL · ASL · BSL
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#0F172A] dark:text-white leading-[1.1]">
                  Every Gesture Deserves to Be{' '}
                  <span className="bg-gradient-to-r from-[#2563EB] via-[#06B6D4] to-[#8B5CF6] bg-clip-text text-transparent">
                    Understood.
                  </span>
                </h1>

                <p className="max-w-xl text-base sm:text-lg text-[#64748B] dark:text-slate-300 leading-relaxed">
                  Break communication barriers with AI-powered two-way sign language translation. Convert text and speech into signs, and gestures into voice and text.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <Link to="/text-to-sign" className="sb-btn-primary px-6 py-3 text-base">
                    Start Translating
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a href="#features" className="sb-btn-secondary px-6 py-3 text-base">
                    Explore Features
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    Two-way live workspace
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    Emergency communication mode
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    Distinct ISL / ASL / BSL support
                  </span>
                </div>
              </motion.div>

              {/* Hero Illustration: Person signing alongside AI translation interface */}
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                className="lg:col-span-6"
              >
                <div className="sb-card relative overflow-hidden p-5 sm:p-6 bg-white dark:bg-[#111827] shadow-soft-lg">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        SignBridge Two-Way Interface Preview
                      </span>
                    </div>
                    <span className="rounded-full bg-[#2563EB]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                      ISL ↔ English
                    </span>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2 items-center">
                    {/* Illustrated Person Signing */}
                    <div className="rounded-2xl bg-gradient-to-b from-blue-50 to-cyan-50/70 dark:from-slate-900 dark:to-slate-950 border border-blue-100 dark:border-slate-800 p-4 flex flex-col items-center">
                      <svg
                        viewBox="0 0 220 190"
                        className="h-44 w-48"
                        role="img"
                        aria-label="Illustration of a person signing a greeting gesture"
                      >
                        <circle cx="110" cy="95" r="76" fill="#2563EB" fillOpacity="0.08" />
                        <path
                          d="M68 130 C68 106 86 96 110 96 C134 96 152 106 152 130 L160 182 L60 182 Z"
                          fill="#2563EB"
                        />
                        <circle cx="110" cy="58" r="24" fill="#FDE68A" />
                        <path d="M86 52 C88 34 132 34 134 52 C123 44 97 44 86 52 Z" fill="#1E293B" />
                        <circle cx="102" cy="56" r="2.2" fill="#0F172A" />
                        <circle cx="118" cy="56" r="2.2" fill="#0F172A" />
                        <path d="M102 66 Q110 72 118 66" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
                        {/* Signing hands */}
                        <path d="M72 118 L48 134 L62 96" stroke="#1D4ED8" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        <circle cx="62" cy="92" r="8" fill="#FDE68A" />
                        <path d="M148 118 L172 102 L162 66" stroke="#06B6D4" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        <circle cx="162" cy="62" r="9" fill="#FDE68A" stroke="#2563EB" strokeWidth="2" />
                        {/* Landmark nodes */}
                        <circle cx="162" cy="62" r="15" stroke="#06B6D4" strokeDasharray="3 3" fill="none" />
                        <circle cx="62" cy="92" r="13" stroke="#8B5CF6" strokeDasharray="3 3" fill="none" />
                      </svg>
                      <span className="mt-1 rounded-full bg-white dark:bg-slate-800 px-3 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-xs">
                        Gesture: HELLO + HOW-ARE-YOU
                      </span>
                    </div>

                    {/* AI Translation Feed Mockup */}
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                          Sign → Text & Speech
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                          “Hello, how are you today?”
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                          <span>Sample Output Card</span>
                          <span className="font-semibold text-[#16A34A]">TTS Ready</span>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#06B6D4]">
                          Voice / Text → Sign Gloss
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                          “I am fine, thank you!”
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {['I', 'FINE', 'THANK-YOU'].map((g) => (
                            <span
                              key={g}
                              className="rounded-md bg-[#2563EB]/10 px-2 py-0.5 text-[10px] font-bold text-[#2563EB]"
                            >
                              {g}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Statistics & Core Capabilities Section */}
        <section className="border-y border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Platform Capabilities & Demo Benchmarks
              </p>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Figures shown below reflect demo workspace targets
              </span>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: 'Two-Way Translation',
                  metric: <AnimatedDemoCounter target={4} suffix=" Modes" />,
                  desc: 'Text, Voice, Sign-to-Text, and Sign-to-Voice unified.',
                },
                {
                  label: 'Real-Time Gesture Recognition',
                  metric: <AnimatedDemoCounter target={3} suffix=" Sign Languages" />,
                  desc: 'Architecture ready for MediaPipe & TensorFlow.js streams.',
                },
                {
                  label: 'Voice-Enabled Communication',
                  metric: <AnimatedDemoCounter target={3} suffix=" Spoken Locales" />,
                  desc: 'Browser SpeechRecognition & SpeechSynthesis integration.',
                },
                {
                  label: 'Accessible Communication',
                  metric: <AnimatedDemoCounter target={100} suffix="% Keyboard Ready" />,
                  desc: 'High-contrast mode, font scaling & reduced-motion support.',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-5"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    {stat.label}
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {stat.metric}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{stat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section (8 cards) */}
        <section id="features" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Complete Accessibility Suite
              </span>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Built for Every Direction of Conversation
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-300">
                Explore interactive workspaces crafted for healthcare, classrooms, workplaces, and daily life.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Link
                    key={feat.title}
                    to={feat.to}
                    className="sb-card group p-5 hover:-translate-y-1 hover:border-[#2563EB]/40 hover:shadow-soft-lg flex flex-col justify-between"
                  >
                    <div>
                      <div className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${feat.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white group-hover:text-[#2563EB] transition-colors">
                        {feat.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                        {feat.desc}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                      Open workspace
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-y border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-[#06B6D4]">
                Simple 3-Step Flow
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                How SignBridge AI Works
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Input your text, voice or gestures.',
                  desc: 'Type a sentence, speak into your microphone, or frame your hands in the webcam preview.',
                  icon: Hand,
                },
                {
                  step: '02',
                  title: 'AI processes and recognizes the input.',
                  desc: 'Language-aware gloss mapping or landmark recognition structures grammar for ISL, ASL, or BSL.',
                  icon: Layers,
                },
                {
                  step: '03',
                  title: 'Receive translated signs, text or speech.',
                  desc: 'Watch animated sign playback, read clear live transcripts, or play natural browser voice output.',
                  icon: Volume2,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-[20px] border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold tracking-widest text-[#2563EB]">
                        STEP {item.step}
                      </span>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-[#2563EB] shadow-xs">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why SignBridge AI + Supported Sign Languages + Accessibility Commitment */}
        <section id="about" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
            <div id="languages" className="grid gap-8 lg:grid-cols-12 items-start">
              <div className="lg:col-span-5 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
                  Why SignBridge AI?
                </span>
                <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  Respecting Linguistic Diversity Across Sign Languages
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Sign languages are not universal gestures—they are full natural languages with unique vocabularies, alphabets, and syntax. SignBridge AI explicitly separates ISL, ASL, and BSL across every translation, learning module, and history log.
                </p>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <Accessibility className="h-4 w-4 text-[#16A34A]" />
                    Accessibility Commitment
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Includes High Contrast mode, adjustable font scaling, reduced-motion toggles, keyboard-navigable controls, Emergency Quick-Access cards, and clear Demo Mode transparency where AI models are not yet attached.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 grid gap-4 sm:grid-cols-3">
                {SIGN_LANGUAGES.map((lang) => (
                  <div key={lang.code} className="sb-card p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg bg-[#2563EB]/10 px-2.5 py-1 text-xs font-extrabold text-[#2563EB]">
                        {lang.code}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">{lang.region}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {lang.name}
                    </h3>
                    <p className="text-[11px] font-semibold text-[#06B6D4]">{lang.alphabetType}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {lang.grammarNotes}
                    </p>
                  </div>
                ))}

                <div className="sm:col-span-3 sb-card p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                    Supported Speech & Text Interfaces:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SPOKEN_LANGUAGES.map((sp) => (
                      <span
                        key={sp.code}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        {sp.name} ({sp.nativeName})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Testimonials (Clearly marked sample content) */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                    Community Stories
                  </span>
                  <h2 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                    Designed With Everyday Scenarios in Mind
                  </h2>
                </div>
                <span className="rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sample Hackathon Persona Feedback
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {SAMPLE_TESTIMONIALS.map((t) => (
                  <div key={t.id} className="sb-card p-5 flex flex-col justify-between space-y-4">
                    <div>
                      <span className="inline-block rounded-full bg-blue-50 dark:bg-blue-950/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                        {t.badge}
                      </span>
                      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        “{t.quote}”
                      </p>
                    </div>
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FAQ & Contact */}
            <div id="faq" className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-3">
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-4">
                  Frequently Asked Questions
                </h2>
                {FAQ_ITEMS.map((item, idx) => {
                  const open = openFaq === idx;
                  return (
                    <div key={item.q} className="sb-card overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : idx)}
                        aria-expanded={open}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 dark:text-white"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180 text-[#2563EB]' : ''}`}
                        />
                      </button>
                      {open && (
                        <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div id="contact" className="lg:col-span-5 sb-card p-6 space-y-4">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Contact & Pilot Inquiries
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Interested in testing SignBridge AI in a school, clinic, or community center? Send us a quick message.
                </p>
                <form onSubmit={handleContactSubmit} className="space-y-3">
                  <div>
                    <label htmlFor="landing-contact-email" className="block text-xs font-semibold mb-1">
                      Email Address
                    </label>
                    <input
                      id="landing-contact-email"
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@organization.org"
                      className="sb-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="landing-contact-msg" className="block text-xs font-semibold mb-1">
                      Message
                    </label>
                    <textarea
                      id="landing-contact-msg"
                      rows={3}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us about your accessibility use case..."
                      className="sb-input resize-none"
                    />
                  </div>
                  <button type="submit" disabled={contactSubmitting} className="sb-btn-primary w-full">
                    {contactSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
