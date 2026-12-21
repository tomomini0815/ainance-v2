import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import './App.css'
import { lazyWithRetry, isChunkLoadError, tryReloadForChunkError } from './utils/lazyWithRetry'

// Components
import { AuthProvider } from './components/AuthProvider'
import { BusinessTypeProvider } from './context/BusinessTypeContext'
import { ThemeProvider } from './context/ThemeContext'
import { FiscalYearProvider } from './context/FiscalYearContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'

// Pages
// Pages (Lazy Loaded)
const LandingPage = lazyWithRetry(() => import('./pages/LandingPage'));
const Dashboard = lazyWithRetry(() => import('./pages/Dashboard'));
const ReceiptProcessing = lazyWithRetry(() => import('./pages/ReceiptProcessing'));
const BudgetAnalysisPage = lazyWithRetry(() => import('./pages/BudgetAnalysisPage'));
const QuickReceiptScan = lazyWithRetry(() => import('./pages/QuickReceiptScan'));
const InvoiceCreation = lazyWithRetry(() => import('./pages/InvoiceCreation'));
const BusinessAnalysis = lazyWithRetry(() => import('./pages/BusinessAnalysis'));
const ChatToBook = lazyWithRetry(() => import('./pages/ChatToBook'));
const BusinessConversion = lazyWithRetry(() => import('./pages/BusinessConversion'));
const IntegrationSettings = lazyWithRetry(() => import('./pages/IntegrationSettings'));
const AccountSettings = lazyWithRetry(() => import('./pages/AccountSettings'));
const TransactionHistory = lazyWithRetry(() => import('./pages/TransactionHistory'));
const ExpenseCategoryDetailsPage = lazyWithRetry(() => import('./pages/ExpenseCategoryDetailsPage'));
const AITransactionList = lazyWithRetry(() => import('./pages/AITransactionList'));
const SubsidyMatching = lazyWithRetry(() => import('./pages/SubsidyMatching'));
const TaxFilingWizard = lazyWithRetry(() => import('./pages/TaxFilingWizard'));
const TaxReturnInputForm = lazyWithRetry(() => import('./components/taxReturn/TaxReturnInputForm').then(module => ({ default: module.TaxReturnInputForm })));
const CorporateTaxInputForm = lazyWithRetry(() => import('./components/corporateTax/CorporateTaxInputForm').then(module => ({ default: module.CorporateTaxInputForm })));
const TaxFilingGuidePage = lazyWithRetry(() => import('./pages/TaxFilingGuidePage'));
const CorporateTaxFilingPage = lazyWithRetry(() => import('./pages/CorporateTaxFilingPage'));
const CorporateTaxGuidePage = lazyWithRetry(() => import('./pages/CorporateTaxGuidePage'));
const CSVImportPage = lazyWithRetry(() => import('./pages/CSVImportPage'));
const QuickTaxFilingPage = lazyWithRetry(() => import('./pages/QuickTaxFilingPage'));
const TransactionInbox = lazyWithRetry(() => import('./pages/TransactionInbox'));
const CumulativeAnalysisPage = lazyWithRetry(() => import('./pages/CumulativeAnalysisPage'));
const TaxReportPage = lazyWithRetry(() => import('./pages/TaxReportPage'));
const YearlySettlementHistory = lazyWithRetry(() => import('./pages/YearlySettlementHistory'));
const LP_Test = lazyWithRetry(() => import('./pages/LP_Test'));
const DemoWorkspace = lazyWithRetry(() => import('./pages/DemoWorkspace'));

const Login = lazyWithRetry(() => import('./pages/Login'));
const DatabaseTestPage = lazyWithRetry(() => import('./pages/DatabaseTestPage'));
const Privacy = lazyWithRetry(() => import('./pages/Privacy'));
const TermsOfService = lazyWithRetry(() => import('./pages/TermsOfService'));
const Contact = lazyWithRetry(() => import('./pages/Contact'));
const LegalNotice = lazyWithRetry(() => import('./pages/LegalNotice'));
const Signup = lazyWithRetry(() => import('./pages/Signup'));
const Pricing = lazyWithRetry(() => import('./pages/Pricing'));
const Support = lazyWithRetry(() => import('./pages/Support'));
const ReceiptTips = lazyWithRetry(() => import('./pages/support/ReceiptTips'));
const InvoiceCompliance = lazyWithRetry(() => import('./pages/support/InvoiceCompliance'));
const AccountDeletion = lazyWithRetry(() => import('./pages/support/AccountDeletion'));
const MultiDevice = lazyWithRetry(() => import('./pages/support/MultiDevice'));
const AccountHelp = lazyWithRetry(() => import('./pages/support/AccountHelp'));
const PaymentHelp = lazyWithRetry(() => import('./pages/support/PaymentHelp'));
const FeatureHelp = lazyWithRetry(() => import('./pages/support/FeatureHelp'));
const Troubleshooting = lazyWithRetry(() => import('./pages/support/Troubleshooting'));
const AccountCreate = lazyWithRetry(() => import('./pages/support/AccountCreate'));
const LoginIssues = lazyWithRetry(() => import('./pages/support/LoginIssues'));
const SocialLogin = lazyWithRetry(() => import('./pages/support/SocialLogin'));
const TwoFactorAuth = lazyWithRetry(() => import('./pages/support/TwoFactorAuth'));
const ChangePassword = lazyWithRetry(() => import('./pages/support/ChangePassword'));
const ForgotPassword = lazyWithRetry(() => import('./pages/support/ForgotPassword'));
const LoginHistory = lazyWithRetry(() => import('./pages/support/LoginHistory'));
const SuspiciousActivity = lazyWithRetry(() => import('./pages/support/SuspiciousActivity'));
const ProfileEdit = lazyWithRetry(() => import('./pages/support/ProfileEdit'));
const EmailChange = lazyWithRetry(() => import('./pages/support/EmailChange'));
const NotificationSettings = lazyWithRetry(() => import('./pages/support/NotificationSettings'));
const PaymentPlans = lazyWithRetry(() => import('./pages/support/PaymentPlans'));
const FreeVsPaid = lazyWithRetry(() => import('./pages/support/FreeVsPaid'));
const PlanUpgrade = lazyWithRetry(() => import('./pages/support/PlanUpgrade'));
const Cancellation = lazyWithRetry(() => import('./pages/support/Cancellation'));
const PaymentMethods = lazyWithRetry(() => import('./pages/support/PaymentMethods'));
const UpdateCard = lazyWithRetry(() => import('./pages/support/UpdateCard'));
const BankTransfer = lazyWithRetry(() => import('./pages/support/BankTransfer'));
const BillingDate = lazyWithRetry(() => import('./pages/support/BillingDate'));
const InvoiceIssuance = lazyWithRetry(() => import('./pages/support/InvoiceIssuance'));
const ReceiptDownload = lazyWithRetry(() => import('./pages/support/ReceiptDownload'));
const QualifiedInvoice = lazyWithRetry(() => import('./pages/support/QualifiedInvoice'));
const BillingHistory = lazyWithRetry(() => import('./pages/support/BillingHistory'));
const ReceiptPhotoGuide = lazyWithRetry(() => import('./pages/support/ReceiptPhotoGuide'));
const ManualEntry = lazyWithRetry(() => import('./pages/support/ManualEntry'));
const CsvImport = lazyWithRetry(() => import('./pages/support/CsvImport'));
const ChatUsage = lazyWithRetry(() => import('./pages/support/ChatUsage'));
const VoiceInputTips = lazyWithRetry(() => import('./pages/support/VoiceInputTips'));
const LineIntegration = lazyWithRetry(() => import('./pages/support/LineIntegration'));
const UnknownEntry = lazyWithRetry(() => import('./pages/support/UnknownEntry'));
const TaxReturnGuide = lazyWithRetry(() => import('./pages/support/TaxReturnGuide'));
const EtaxLinkage = lazyWithRetry(() => import('./pages/support/EtaxLinkage'));
const InvoiceCreationGuide = lazyWithRetry(() => import('./pages/support/InvoiceCreationGuide'));
const FormDownload = lazyWithRetry(() => import('./pages/support/FormDownload'));
const DashboardGuide = lazyWithRetry(() => import('./pages/support/DashboardGuide'));
const ManagementReport = lazyWithRetry(() => import('./pages/support/ManagementReport'));
const CashFlowForecast = lazyWithRetry(() => import('./pages/support/CashFlowForecast'));
const CustomReport = lazyWithRetry(() => import('./pages/support/CustomReport'));
const LoginFailedError = lazyWithRetry(() => import('./pages/support/LoginFailedError'));
const ImageUploadError = lazyWithRetry(() => import('./pages/support/ImageUploadError'));

const WhiteScreen = lazyWithRetry(() => import('./pages/support/WhiteScreen'));
const OfflineMode = lazyWithRetry(() => import('./pages/support/OfflineMode'));
const SyncError = lazyWithRetry(() => import('./pages/support/SyncError'));

const SlowPerformance = lazyWithRetry(() => import('./pages/support/SlowPerformance'));

const SystemRequirements = lazyWithRetry(() => import('./pages/support/SystemRequirements'));
const ClearCache = lazyWithRetry(() => import('./pages/support/ClearCache'));
const BugReport = lazyWithRetry(() => import('./pages/support/BugReport'));

// プリロード関数
const preloadRoute = (importFunc: () => Promise<any>) => {
  importFunc().catch(() => {});
};

// 重要なページをプリロード
preloadRoute(() => import('./pages/Dashboard'));
preloadRoute(() => import('./pages/Login'));
preloadRoute(() => import('./pages/LandingPage'));

// Loading Fallback
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
      <p className="mt-4 text-text-muted">読み込み中...</p>
    </div>
  </div>
);

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; isChunkError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, isChunkError: isChunkLoadError(error) };
  }

  componentDidCatch(error: Error) {
    console.error('AppErrorBoundary caught error:', error);
    if (isChunkLoadError(error)) {
      tryReloadForChunkError();
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-background p-4">
          <div className="bg-surface border border-border rounded-xl p-6 max-w-md w-full text-center shadow-xs space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-text-main">
              {this.state.isChunkError
                ? 'アプリが最新バージョンに更新されました'
                : 'ページの表示中にエラーが発生しました'}
            </h2>
            <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
              再読み込みすると最新の内容が正しく表示されます。
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center h-10 px-5 bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-semibold transition-colors active:scale-[0.98]"
            >
              再読み込みする
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <FiscalYearProvider>
          <BusinessTypeProvider>
            <Toaster position="top-right" />
            <AppErrorBoundary>
            <React.Suspense fallback={<PageLoader />}>
              <Routes>
                {/* パブリックルート */}
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/demo" element={<DemoWorkspace />} />

                {/* 保護されたルート - Layoutでラップ */}
                <Route element={<Layout />}>
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <Dashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/receipt-processing"
                    element={
                      <ProtectedRoute>
                        <ReceiptProcessing />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/quick-scan"
                    element={
                      <ProtectedRoute>
                        <QuickReceiptScan />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/invoice-creation"
                    element={
                      <ProtectedRoute>
                        <InvoiceCreation />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/business-analysis"
                    element={
                      <ProtectedRoute>
                        <BusinessAnalysis />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/cumulative-analysis"
                    element={
                      <ProtectedRoute>
                        <CumulativeAnalysisPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/tax-report"
                    element={
                      <ProtectedRoute>
                        <TaxReportPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/chat-to-book"
                    element={
                      <ProtectedRoute>
                        <ChatToBook />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/business-conversion"
                    element={
                      <ProtectedRoute>
                        <BusinessConversion />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/integration-settings"
                    element={
                      <ProtectedRoute>
                        <IntegrationSettings />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account-settings"
                    element={
                      <ProtectedRoute>
                        <AccountSettings />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/transaction-history"
                    element={
                      <ProtectedRoute>
                        <TransactionHistory />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/expense-breakdown"
                    element={
                      <ProtectedRoute>
                        <ExpenseCategoryDetailsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/ai-transaction-list"
                    element={
                      <ProtectedRoute>
                        <AITransactionList />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/transaction-inbox"
                    element={
                      <ProtectedRoute>
                        <TransactionInbox />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/subsidy-matching"
                    element={
                      <ProtectedRoute>
                        <SubsidyMatching />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/tax-filing-wizard"
                    element={
                      <ProtectedRoute>
                        <TaxFilingWizard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/tax-return-input"
                    element={
                      <ProtectedRoute>
                        <TaxReturnInputForm />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/corporate-tax-input"
                    element={
                      <ProtectedRoute>
                        <CorporateTaxInputForm />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/tax-filing-guide"
                    element={
                      <ProtectedRoute>
                        <TaxFilingGuidePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/corporate-tax"
                    element={
                      <ProtectedRoute>
                        <CorporateTaxFilingPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/settlement-history"
                    element={
                      <ProtectedRoute>
                        <YearlySettlementHistory />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/corporate-tax-guide"
                    element={
                      <ProtectedRoute>
                        <CorporateTaxGuidePage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/csv-import"
                    element={
                      <ProtectedRoute>
                        <CSVImportPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/quick-tax-filing"
                    element={
                      <ProtectedRoute>
                        <QuickTaxFilingPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/database-test"
                    element={
                      <ProtectedRoute>
                        <DatabaseTestPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Public Pages */}
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/support" element={<Support />} />
                <Route path="/support/receipt-tips" element={<ReceiptTips />} />
                <Route path="/support/invoice-compliance" element={<InvoiceCompliance />} />
                <Route path="/support/account-deletion" element={<AccountDeletion />} />
                <Route path="/support/multi-device" element={<MultiDevice />} />
                <Route path="/support/account" element={<AccountHelp />} />
                <Route path="/support/payment" element={<PaymentHelp />} />
                <Route path="/support/features" element={<FeatureHelp />} />
                <Route path="/support/troubleshooting" element={<Troubleshooting />} />
                <Route path="/support/account/create" element={<AccountCreate />} />
                <Route path="/support/account/login-issues" element={<LoginIssues />} />
                <Route path="/support/account/social-login" element={<SocialLogin />} />
                <Route path="/support/account/2fa" element={<TwoFactorAuth />} />
                <Route path="/support/account/change-password" element={<ChangePassword />} />
                <Route path="/support/account/forgot-password" element={<ForgotPassword />} />
                <Route path="/support/account/login-history" element={<LoginHistory />} />
                <Route path="/support/account/suspicious-activity" element={<SuspiciousActivity />} />
                <Route path="/support/account/profile-edit" element={<ProfileEdit />} />
                <Route path="/support/account/email-change" element={<EmailChange />} />
                <Route path="/support/account/notification-settings" element={<NotificationSettings />} />
                <Route path="/support/payment/plans" element={<PaymentPlans />} />
                <Route path="/support/payment/free-vs-paid" element={<FreeVsPaid />} />
                <Route path="/support/payment/upgrade" element={<PlanUpgrade />} />
                <Route path="/support/payment/cancellation" element={<Cancellation />} />
                <Route path="/support/payment/methods" element={<PaymentMethods />} />
                <Route path="/support/payment/update-card" element={<UpdateCard />} />
                <Route path="/support/payment/bank-transfer" element={<BankTransfer />} />
                <Route path="/support/payment/billing-date" element={<BillingDate />} />
                <Route path="/support/payment/invoice-issuance" element={<InvoiceIssuance />} />
                <Route path="/support/payment/receipt-download" element={<ReceiptDownload />} />
                <Route path="/support/payment/qualified-invoice" element={<QualifiedInvoice />} />
                <Route path="/support/payment/billing-history" element={<BillingHistory />} />
                <Route path="/support/features/receipt-photo" element={<ReceiptPhotoGuide />} />
                <Route path="/support/features/manual-entry" element={<ManualEntry />} />
                <Route path="/support/features/csv-import" element={<CsvImport />} />
                <Route path="/support/features/chat-usage" element={<ChatUsage />} />
                <Route path="/support/features/voice-input" element={<VoiceInputTips />} />
                <Route path="/support/features/line-integration" element={<LineIntegration />} />
                <Route path="/support/features/unknown-entry" element={<UnknownEntry />} />
                <Route path="/support/features/tax-return" element={<TaxReturnGuide />} />
                <Route path="/support/features/etax-linkage" element={<EtaxLinkage />} />
                <Route path="/support/features/invoice-creation" element={<InvoiceCreationGuide />} />
                <Route path="/support/features/form-download" element={<FormDownload />} />
                <Route path="/support/features/dashboard" element={<DashboardGuide />} />
                <Route path="/support/features/management-report" element={<ManagementReport />} />
                <Route path="/support/features/cash-flow" element={<CashFlowForecast />} />
                <Route path="/support/features/custom-report" element={<CustomReport />} />
                <Route path="/support/troubleshooting/login-failed" element={<LoginFailedError />} />
                <Route path="/support/troubleshooting/image-upload" element={<ImageUploadError />} />

                <Route path="/support/troubleshooting/white-screen" element={<WhiteScreen />} />
                <Route path="/support/troubleshooting/offline-mode" element={<OfflineMode />} />
                <Route path="/support/troubleshooting/sync-error" element={<SyncError />} />

                <Route path="/support/troubleshooting/slow-performance" element={<SlowPerformance />} />

                <Route path="/support/troubleshooting/system-requirements" element={<SystemRequirements />} />
                <Route path="/support/troubleshooting/clear-cache" element={<ClearCache />} />
                <Route path="/support/troubleshooting/bug-report" element={<BugReport />} />
                <Route path="/legal" element={<LegalNotice />} />
                <Route path="/lp-test" element={<LP_Test />} />

                {/* デフォルトルート */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/budget-analysis" element={<React.Suspense fallback={<div className="flex justify-center p-8">Loading...</div>}><BudgetAnalysisPage /></React.Suspense>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </React.Suspense>
            </AppErrorBoundary>
          </BusinessTypeProvider>
        </FiscalYearProvider>
      </AuthProvider>
    </ThemeProvider >
  )
}

export default App
