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
const DealsPage = lazyPage(() => import('./pages/products/DealsPage'), 'DealsPage');
const CategoriesPage = lazyPage(() => import('./pages/products/CategoriesPage'), 'CategoriesPage');
const ProductsPage = lazyPage(() => import('./pages/products/ProductsPage'), 'ProductsPage');
const ProductFormPage = lazyPage(() => import('./pages/products/ProductFormPage'), 'ProductFormPage');
const ProductDetailPage = lazyPage(() => import('./pages/products/ProductDetailPage'), 'ProductDetailPage');
const InventoryOverviewPage = lazyPage(() => import('./pages/inventory/InventoryOverviewPage'), 'InventoryOverviewPage');
const StockMovementsPage = lazyPage(() => import('./pages/inventory/StockMovementsPage'), 'StockMovementsPage');
const StockAdjustmentsPage = lazyPage(() => import('./pages/inventory/StockAdjustmentsPage'), 'StockAdjustmentsPage');
const StockCountsPage = lazyPage(() => import('./pages/inventory/StockCountsPage'), 'StockCountsPage');
const BarcodeLabelsPage = lazyPage(() => import('./pages/inventory/BarcodeLabelsPage'), 'BarcodeLabelsPage');
const SalesPage = lazyPage(() => import('./pages/sales/SalesPage'), 'SalesPage');
const InvoiceDetailPage = lazyPage(() => import('./pages/sales/InvoiceDetailPage'), 'InvoiceDetailPage');
const ReturnsPage = lazyPage(() => import('./pages/sales/ReturnsPage'), 'ReturnsPage');
const NewReturnPage = lazyPage(() => import('./pages/sales/NewReturnPage'), 'NewReturnPage');
const PurchasesPage = lazyPage(() => import('./pages/purchases/PurchasesPage'), 'PurchasesPage');
const PurchaseFormPage = lazyPage(() => import('./pages/purchases/PurchaseFormPage'), 'PurchaseFormPage');
const PurchaseDetailPage = lazyPage(() => import('./pages/purchases/PurchaseDetailPage'), 'PurchaseDetailPage');
const CustomersPage = lazyPage(() => import('./pages/customers/CustomersPage'), 'CustomersPage');
const CustomerDetailPage = lazyPage(() => import('./pages/customers/CustomerDetailPage'), 'CustomerDetailPage');
const SuppliersPage = lazyPage(() => import('./pages/suppliers/SuppliersPage'), 'SuppliersPage');
const SupplierDetailPage = lazyPage(() => import('./pages/suppliers/SupplierDetailPage'), 'SupplierDetailPage');
const ExpensesPage = lazyPage(() => import('./pages/ExpensesPage'), 'ExpensesPage');
const RegisterCurrentPage = lazyPage(() => import('./pages/register/RegisterCurrentPage'), 'RegisterCurrentPage');
const OpenRegisterPage = lazyPage(() => import('./pages/register/OpenRegisterPage'), 'OpenRegisterPage');
const CloseRegisterPage = lazyPage(() => import('./pages/register/CloseRegisterPage'), 'CloseRegisterPage');
const RegisterHistoryPage = lazyPage(() => import('./pages/register/RegisterHistoryPage'), 'RegisterHistoryPage');
const EmployeesPage = lazyPage(() => import('./pages/employees/EmployeesPage'), 'EmployeesPage');
const EmployeeDetailPage = lazyPage(() => import('./pages/employees/EmployeeDetailPage'), 'EmployeeDetailPage');
const ReportsCentrePage = lazyPage(() => import('./pages/reports/ReportsCentrePage'), 'ReportsCentrePage');
const SalesReportPage = lazyPage(() => import('./pages/reports/SalesReportPage'), 'SalesReportPage');
const InventoryReportPage = lazyPage(() => import('./pages/reports/InventoryReportPage'), 'InventoryReportPage');
const PurchaseReportPage = lazyPage(() => import('./pages/reports/PurchaseReportPage'), 'PurchaseReportPage');
const ProfitReportPage = lazyPage(() => import('./pages/reports/ProfitReportPage'), 'ProfitReportPage');
const TaxReportPage = lazyPage(() => import('./pages/reports/TaxReportPage'), 'TaxReportPage');
const NotificationsPage = lazyPage(() => import('./pages/NotificationsPage'), 'NotificationsPage');
const AuditLogsPage = lazyPage(() => import('./pages/AuditLogsPage'), 'AuditLogsPage');
const SettingsOverviewPage = lazyPage(() => import('./pages/settings/SettingsOverviewPage'), 'SettingsOverviewPage');
const BusinessSettingsPage = lazyPage(() => import('./pages/settings/BusinessSettingsPage'), 'BusinessSettingsPage');
const POSCountersPage = lazyPage(() => import('./pages/settings/POSCountersPage'), 'POSCountersPage');
const PosSettingsPage = lazyPage(() => import('./pages/settings/PosSettingsPage'), 'PosSettingsPage');
const ReceiptDesignerPage = lazyPage(() => import('./pages/settings/ReceiptDesignerPage'), 'ReceiptDesignerPage');
const TaxSettingsPage = lazyPage(() => import('./pages/settings/TaxSettingsPage'), 'TaxSettingsPage');
const PaymentSettingsPage = lazyPage(() => import('./pages/settings/PaymentSettingsPage'), 'PaymentSettingsPage');
const RolesSettingsPage = lazyPage(() => import('./pages/settings/RolesSettingsPage'), 'RolesSettingsPage');
const PrinterSettingsPage = lazyPage(() => import('./pages/settings/PrinterSettingsPage'), 'PrinterSettingsPage');
const BackupSettingsPage = lazyPage(() => import('./pages/settings/BackupSettingsPage'), 'BackupSettingsPage');
const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage'), 'NotFoundPage');
const ReservationsPage = lazyPage(() => import('./pages/reservations/ReservationsPage'), 'ReservationsPage');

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
                <Route path="/dashboard" element={<ErrorBoundary><DashboardPage /></ErrorBoundary>}/>
                <Route path="/tables" element={<RequirePermission module="pos"><TablesPage /></RequirePermission>} />
                <Route path="/pos" element={<RequirePermission module="pos"><POSPage /></RequirePermission>} />
                <Route path="/kitchen" element={<RequirePermission module="pos"><KitchenDisplayPage /></RequirePermission>} />

                <Route path="/categories" element={<RequirePermission module="products"><CategoriesPage /></RequirePermission>} />
                <Route path="/deals" element={<RequirePermission module="products"><DealsPage /></RequirePermission>} />
                <Route path="/products" element={<RequirePermission module="products"><ProductsPage /></RequirePermission>} />
                <Route path="/products/new" element={<RequirePermission module="products" action="create"><ProductFormPage /></RequirePermission>} />
                <Route path="/products/:id" element={<RequirePermission module="products"><ProductDetailPage /></RequirePermission>} />
                <Route path="/products/:id/edit" element={<RequirePermission module="products" action="edit"><ProductFormPage /></RequirePermission>} />

                <Route path="/inventory" element={<RequirePermission module="inventory"><InventoryOverviewPage /></RequirePermission>} />
                <Route path="/inventory/movements" element={<RequirePermission module="inventory"><StockMovementsPage /></RequirePermission>} />
                <Route path="/inventory/adjustments" element={<RequirePermission module="inventory" action="edit"><StockAdjustmentsPage /></RequirePermission>} />
                <Route path="/inventory/counts" element={<RequirePermission module="inventory"><StockCountsPage /></RequirePermission>} />
                <Route path="/inventory/barcodes" element={<RequirePermission module="inventory"><BarcodeLabelsPage /></RequirePermission>} />

                <Route path="/sales" element={<RequirePermission module="sales"><SalesPage /></RequirePermission>} />
                <Route path="/sales/returns" element={<Navigate to="/sales?tab=returns" replace />} />
                <Route path="/sales/returns/new" element={<RequirePermission module="sales" action="refund"><NewReturnPage /></RequirePermission>} />
                <Route path="/sales/:id" element={<RequirePermission module="sales"><InvoiceDetailPage /></RequirePermission>} />

                <Route path="/purchases" element={<RequirePermission module="purchases"><PurchasesPage /></RequirePermission>} />
                <Route path="/purchases/new" element={<RequirePermission module="purchases" action="create"><PurchaseFormPage /></RequirePermission>} />
                <Route path="/purchases/:id" element={<RequirePermission module="purchases"><PurchaseDetailPage /></RequirePermission>} />

                <Route path="/customers" element={<RequirePermission module="customers"><CustomersPage /></RequirePermission>} />
                <Route path="/customers/:id" element={<RequirePermission module="customers"><CustomerDetailPage /></RequirePermission>} />

                <Route path="/suppliers" element={<RequirePermission module="suppliers"><SuppliersPage /></RequirePermission>} />
                <Route path="/suppliers/:id" element={<RequirePermission module="suppliers"><SupplierDetailPage /></RequirePermission>} />

                <Route path="/expenses" element={<RequirePermission module="expenses"><ExpensesPage /></RequirePermission>} />

                <Route path="/register" element={<RequirePermission module="register"><RegisterCurrentPage /></RequirePermission>} />
                <Route path="/register/open" element={<RequirePermission module="register" action="create"><OpenRegisterPage /></RequirePermission>} />
                <Route path="/register/close" element={<RequirePermission module="register" action="create"><CloseRegisterPage /></RequirePermission>} />
                <Route path="/register/history" element={<RequirePermission module="register"><RegisterHistoryPage /></RequirePermission>} />

                <Route path="/employees" element={<RequirePermission module="employees"><EmployeesPage /></RequirePermission>} />
                <Route path="/employees/:id" element={<RequirePermission module="employees"><EmployeeDetailPage /></RequirePermission>} />

                <Route path="/reports" element={<RequirePermission module="reports"><ReportsCentrePage /></RequirePermission>} />
                <Route path="/reports/sales" element={<RequirePermission module="reports"><SalesReportPage /></RequirePermission>} />
                <Route path="/reports/inventory" element={<RequirePermission module="reports"><InventoryReportPage /></RequirePermission>} />
                <Route path="/reports/purchases" element={<RequirePermission module="reports"><PurchaseReportPage /></RequirePermission>} />
                <Route path="/reports/profit" element={<RequirePermission module="reports"><ProfitReportPage /></RequirePermission>} />
                <Route path="/reports/tax" element={<RequirePermission module="reports"><TaxReportPage /></RequirePermission>} />

                <Route path="/notifications" element={<RequirePermission module="notifications"><NotificationsPage /></RequirePermission>} />
                <Route path="/audit-logs" element={<RequirePermission module="audit"><AuditLogsPage /></RequirePermission>} />

                <Route path="/settings" element={<RequirePermission module="settings"><SettingsOverviewPage /></RequirePermission>} />
                <Route path="/settings/business" element={<RequirePermission module="settings" action="edit"><BusinessSettingsPage /></RequirePermission>} />
                <Route path="/settings/counters" element={<RequirePermission module="settings"><POSCountersPage /></RequirePermission>} />
                <Route path="/settings/pos" element={<RequirePermission module="settings" action="edit"><PosSettingsPage /></RequirePermission>} />
                <Route path="/settings/receipt" element={<RequirePermission module="settings" action="edit"><ReceiptDesignerPage /></RequirePermission>} />
                <Route path="/settings/tax" element={<RequirePermission module="settings" action="edit"><TaxSettingsPage /></RequirePermission>} />
                <Route path="/settings/payments" element={<RequirePermission module="settings" action="edit"><PaymentSettingsPage /></RequirePermission>} />
                <Route path="/settings/users" element={<Navigate to="/employees" replace />} />
                <Route path="/settings/roles" element={<RequirePermission module="settings"><RolesSettingsPage /></RequirePermission>} />
                <Route path="/settings/printer" element={<RequirePermission module="settings" action="edit"><PrinterSettingsPage /></RequirePermission>} />
                <Route path="/settings/backup" element={<RequirePermission module="settings" action="edit"><BackupSettingsPage /></RequirePermission>} />

                <Route path="/reservations" element={<RequirePermission module="pos"><ReservationsPage /></RequirePermission>} />

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </Suspense>
          </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
    </AppProviders>);
}