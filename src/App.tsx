import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { AppRoutes } from '@/routes/AppRoutes';
import { NotificationToast } from '@/components/common/NotificationToast';
import { EmergencyModal } from '@/components/common/EmergencyModal';
import { FloatingHelpButton } from '@/components/common/FloatingHelpButton';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <EmergencyModal />
          <FloatingHelpButton />
          <NotificationToast />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
