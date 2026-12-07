import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { LandingPage } from '@/pages/Landing/LandingPage';
import { LoginPage } from '@/pages/Auth/LoginPage';
import { RegisterPage } from '@/pages/Auth/RegisterPage';
import { VerifyOtpPage } from '@/pages/Auth/VerifyOtpPage';
import { ForgotPasswordPage } from '@/pages/Auth/ForgotPasswordPage';
import { DashboardPage } from '@/pages/Dashboard/DashboardPage';
import { TextToSignPage } from '@/pages/TextToSign/TextToSignPage';
import { VoiceToSignPage } from '@/pages/VoiceToSign/VoiceToSignPage';
import { SignToTextPage } from '@/pages/SignToText/SignToTextPage';
import { SignToVoicePage } from '@/pages/SignToVoice/SignToVoicePage';
import { LiveTranslatorPage } from '@/pages/LiveTranslator/LiveTranslatorPage';
import { LearningPage } from '@/pages/Learning/LearningPage';
import { HistoryPage } from '@/pages/History/HistoryPage';
import { SavedTranslationsPage } from '@/pages/History/SavedTranslationsPage';
import { ProfilePage } from '@/pages/Profile/ProfilePage';
import { SettingsPage } from '@/pages/Profile/SettingsPage';
import { HelpSupportPage } from '@/pages/Profile/HelpSupportPage';
import { AdminDashboardPage } from '@/pages/Admin/AdminDashboardPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public & Auth Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-otp" element={<VerifyOtpPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Accessible Translation & Learning Workspaces */}
      <Route path="/text-to-sign" element={<TextToSignPage />} />
      <Route path="/voice-to-sign" element={<VoiceToSignPage />} />
      <Route path="/sign-to-text" element={<SignToTextPage />} />
      <Route path="/sign-to-voice" element={<SignToVoicePage />} />
      <Route path="/live-translator" element={<LiveTranslatorPage />} />
      <Route path="/learning" element={<LearningPage />} />
      <Route path="/help" element={<HelpSupportPage />} />

      {/* Protected User Workspace Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <HistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/saved"
        element={
          <ProtectedRoute>
            <SavedTranslationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        }
      />

      {/* Protected Admin Route */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
