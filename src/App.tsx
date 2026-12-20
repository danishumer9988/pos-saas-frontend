import React, { Suspense, lazy } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProviders } from './contexts/AppProviders';
import { AppLayout } from './components/layout/AppLayout';
import { RequireAuth } from './components/layout/RequireAuth';
import { RequirePermission } from './components/layout/RequirePermission';
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { TwoFactorPage } from './pages/auth/TwoFactorPage';
import { LandingPage } from './pages/LandingPage';
import ErrorBoundary from './components/ErrorBoundary';

const lazyPage = <T extends Record<string, React.ComponentType>,>(
loader: () => Promise<T>,
key: keyof T) =>
lazy(() => loader().then((module) => ({ default: module[key] as React.ComponentType })));

const PlatformAdmin = lazyPage(() => import('./platform-admin/PlatformAdmin'), 'default');
const DashboardPage = lazyPage(() => import('./pages/DashboardPage'), 'DashboardPage');
const SignupPage = lazyPage(() => import('./pages/auth/SignupPage'), 'SignupPage');
const TablesPage = lazyPage(() => import('./pages/tables/TablesPage'), 'TablesPage');
const KitchenDisplayPage = lazyPage(() => import('./pages/KitchenDisplayPage'), 'KitchenDisplayPage');
const POSPage = lazyPage(() => import('./pages/POSPage'), 'POSPage');
const ProductsPage = lazyPage(() => import('./pages/products/ProductsPage'), 'ProductsPage');
const ProductFormPage = lazyPage(() => import('./pages/products/ProductFormPage'), 'ProductFormPage');
const ProductDetailPage = lazyPage(() => import('./pages/products/ProductDetailPage'), 'ProductDetailPage');
const InventoryPage = lazyPage(() => import('./pages/inventory/InventoryPage'), 'InventoryPage');
const SalesPage = lazyPage(() => import('./pages/sales/SalesPage'), 'SalesPage');
const InvoiceDetailPage = lazyPage(() => import('./pages/sales/InvoiceDetailPage'), 'InvoiceDetailPage');
const NewReturnPage = lazyPage(() => import('./pages/sales/NewReturnPage'), 'NewReturnPage');
const PurchasesPage = lazyPage(() => import('./pages/purchases/PurchasesPage'), 'PurchasesPage');
const PurchaseDetailPage = lazyPage(() => import('./pages/purchases/PurchaseDetailPage'), 'PurchaseDetailPage');
const CustomersPage = lazyPage(() => import('./pages/customers/CustomersPage'), 'CustomersPage');
const CustomerDetailPage = lazyPage(() => import('./pages/customers/CustomerDetailPage'), 'CustomerDetailPage');
const SuppliersPage = lazyPage(() => import('./pages/suppliers/SuppliersPage'), 'SuppliersPage');
const SupplierDetailPage = lazyPage(() => import('./pages/suppliers/SupplierDetailPage'), 'SupplierDetailPage');
const ExpensesPage = lazyPage(() => import('./pages/ExpensesPage'), 'ExpensesPage');
const RegisterPage = lazyPage(() => import('./pages/register/RegisterPage'), 'RegisterPage');
const EmployeesPage = lazyPage(() => import('./pages/employees/EmployeesPage'), 'EmployeesPage');
const EmployeeDetailPage = lazyPage(() => import('./pages/employees/EmployeeDetailPage'), 'EmployeeDetailPage');
const ReportsPage = lazyPage(() => import('./pages/reports/ReportsPage'), 'ReportsPage');
const NotificationsPage = lazyPage(() => import('./pages/NotificationsPage'), 'NotificationsPage');
const AuditLogsPage = lazyPage(() => import('./pages/AuditLogsPage'), 'AuditLogsPage');
const SettingsOverviewPage = lazyPage(() => import('./pages/settings/SettingsOverviewPage'), 'SettingsOverviewPage');
const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage'), 'NotFoundPage');
const ReservationsPage = lazyPage(() => import('./pages/reservations/ReservationsPage'), 'ReservationsPage');
const DineInManagementPage = lazyPage(() => import('./pages/dinein/DineInManagementPage'), 'DineInManagementPage');
const TakeawayManagementPage = lazyPage(() => import('./pages/channels/ChannelOrdersPage'), 'TakeawayManagementPage');
const DeliveryManagementPage = lazyPage(() => import('./pages/channels/ChannelOrdersPage'), 'DeliveryManagementPage');
const TaxServicePage = lazyPage(() => import('./pages/settings/TaxServicePage'), 'TaxServicePage');

function PageFallback() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', flex: 1, minHeight: 280 }}>
      <CircularProgress size={28} />
    </Box>);
}

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <ErrorBoundary>
          <Suspense fallback={<div>Loading...</div>}>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/platform-admin/*" element={<PlatformAdmin />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/two-factor" element={<TwoFactorPage />} />

              <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
                <Route path="/dashboard" element={<RequirePermission module="dashboard"><DashboardPage /></RequirePermission>} />
                <Route path="/tables" element={<RequirePermission module="pos"><TablesPage /></RequirePermission>} />
                <Route path="/pos" element={<RequirePermission module="pos"><POSPage /></RequirePermission>} />
                <Route path="/kitchen" element={<RequirePermission module="pos"><KitchenDisplayPage /></RequirePermission>} />

                <Route path="/products" element={<RequirePermission module="products"><ProductsPage /></RequirePermission>} />
                <Route path="/products/new" element={<RequirePermission module="products" action="create"><ProductFormPage /></RequirePermission>} />
                <Route path="/products/:id" element={<RequirePermission module="products"><ProductDetailPage /></RequirePermission>} />
                <Route path="/products/:id/edit" element={<RequirePermission module="products" action="edit"><ProductFormPage /></RequirePermission>} />
                <Route path="/categories" element={<Navigate to="/products?tab=categories" replace />} />
                <Route path="/deals" element={<Navigate to="/products?tab=deals" replace />} />

                <Route path="/inventory" element={<RequirePermission module="inventory"><InventoryPage /></RequirePermission>} />
                <Route path="/inventory/movements" element={<Navigate to="/inventory?tab=movements" replace />} />
                <Route path="/inventory/adjustments" element={<Navigate to="/inventory?tab=adjustments" replace />} />

                <Route path="/sales" element={<RequirePermission module="sales"><SalesPage /></RequirePermission>} />
                <Route path="/sales/returns" element={<Navigate to="/sales?tab=returns" replace />} />
                <Route path="/sales/returns/new" element={<RequirePermission module="sales" action="refund"><NewReturnPage /></RequirePermission>} />
                <Route path="/sales/:id" element={<RequirePermission module="sales"><InvoiceDetailPage /></RequirePermission>} />

                <Route path="/purchases" element={<RequirePermission module="purchases"><PurchasesPage /></RequirePermission>} />
                <Route path="/purchases/new" element={<Navigate to="/purchases?tab=new" replace />} />
                <Route path="/purchases/:id" element={<RequirePermission module="purchases"><PurchaseDetailPage /></RequirePermission>} />

                <Route path="/customers" element={<RequirePermission module="customers"><CustomersPage /></RequirePermission>} />
                <Route path="/customers/:id" element={<RequirePermission module="customers"><CustomerDetailPage /></RequirePermission>} />

                <Route path="/suppliers" element={<RequirePermission module="suppliers"><SuppliersPage /></RequirePermission>} />
                <Route path="/suppliers/:id" element={<RequirePermission module="suppliers"><SupplierDetailPage /></RequirePermission>} />

                <Route path="/expenses" element={<RequirePermission module="expenses"><ExpensesPage /></RequirePermission>} />

                <Route path="/register" element={<RequirePermission module="register"><RegisterPage /></RequirePermission>} />
                <Route path="/register/open" element={<Navigate to="/register?tab=open" replace />} />
                <Route path="/register/close" element={<Navigate to="/register?tab=close" replace />} />
                <Route path="/register/history" element={<Navigate to="/register?tab=history" replace />} />

                <Route path="/employees" element={<RequirePermission module="employees"><EmployeesPage /></RequirePermission>} />
                <Route path="/employees/:id" element={<RequirePermission module="employees"><EmployeeDetailPage /></RequirePermission>} />

                <Route path="/reports" element={<RequirePermission module="reports"><ReportsPage /></RequirePermission>} />
                <Route path="/reports/sales" element={<Navigate to="/reports?tab=sales" replace />} />
                <Route path="/reports/inventory" element={<Navigate to="/reports?tab=inventory" replace />} />
                <Route path="/reports/purchases" element={<Navigate to="/reports?tab=purchases" replace />} />
                <Route path="/reports/profit" element={<Navigate to="/reports?tab=profit" replace />} />
                <Route path="/reports/tax" element={<Navigate to="/reports?tab=tax" replace />} />

                <Route path="/notifications" element={<RequirePermission module="notifications"><NotificationsPage /></RequirePermission>} />
                <Route path="/audit-logs" element={<RequirePermission module="audit"><AuditLogsPage /></RequirePermission>} />

                {/* Business Settings — tabbed container (includes Roles & Permissions) */}
                <Route path="/settings" element={<Navigate to="/settings/business" replace />} />
                <Route path="/settings/business" element={<RequirePermission module="settings"><SettingsOverviewPage /></RequirePermission>} />
                <Route path="/settings/counters" element={<Navigate to="/settings/business?tab=counters" replace />} />
                <Route path="/settings/pos" element={<Navigate to="/settings/business?tab=pos" replace />} />
                <Route path="/settings/receipt" element={<Navigate to="/settings/business?tab=receipt" replace />} />
                <Route path="/settings/payments" element={<Navigate to="/settings/business?tab=payments" replace />} />
                <Route path="/settings/printer" element={<Navigate to="/settings/business?tab=printer" replace />} />
                <Route path="/settings/backup" element={<Navigate to="/settings/business?tab=backup" replace />} />
                <Route path="/settings/roles" element={<Navigate to="/settings/business?tab=roles" replace />} />
                <Route path="/settings/tax" element={<Navigate to="/tax-service" replace />} />
                <Route path="/settings/users" element={<Navigate to="/employees" replace />} />
                <Route path="/tax-service" element={<RequirePermission module="settings" action="edit"><TaxServicePage /></RequirePermission>} />

                <Route path="/reservations" element={<RequirePermission module="pos"><ReservationsPage /></RequirePermission>} />
                <Route path="/dine-in" element={<RequirePermission module="pos"><DineInManagementPage /></RequirePermission>}/>
                <Route path="/takeaway" element={<RequirePermission module="pos"><TakeawayManagementPage /></RequirePermission>}/>
                <Route path="/delivery" element={<RequirePermission module="pos"><DeliveryManagementPage /></RequirePermission> }/>

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </Suspense>
          </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
    </AppProviders>);
}