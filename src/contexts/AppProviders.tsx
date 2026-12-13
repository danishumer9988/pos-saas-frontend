import { ThemeModeProvider } from './ThemeModeContext';
import { ToastProvider } from './ToastContext';
import { AuthProvider } from './AuthContext';
import { SettingsProvider } from './SettingsContext';
import { NotificationsProvider } from './NotificationsContext';
import { RegisterProvider } from './RegisterContext';
import { CartProvider } from './CartContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeModeProvider>
      <ToastProvider>
        <AuthProvider>
          <SettingsProvider>
              <NotificationsProvider>
                <RegisterProvider>
                  <CartProvider>{children}</CartProvider>
                </RegisterProvider>
              </NotificationsProvider>
          </SettingsProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeModeProvider>
  );
}