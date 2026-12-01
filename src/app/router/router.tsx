import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import { createBrowserRouter } from 'react-router'
import { PageLoader } from '@/app/layouts/PageLoader'
import { GuestOnly, RequireAuth } from '@/core/auth/guards'
import { LandingPage } from '@/pages/LandingPage'

// Route-level code splitting: each page is its own chunk.
const named = <K extends string>(loader: () => Promise<Record<K, ComponentType>>, name: K): LazyExoticComponent<ComponentType> =>
  lazy(() => loader().then((m) => ({ default: m[name] })))

const AppLayout = named(() => import('@/app/layouts/AppLayout'), 'AppLayout')
const LoginPage = named(() => import('@/pages/auth/LoginPage'), 'LoginPage')
const RegisterPage = named(() => import('@/pages/auth/RegisterPage'), 'RegisterPage')
const ForgotPasswordPage = named(() => import('@/pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage')
const ResetPasswordPage = named(() => import('@/pages/auth/ResetPasswordPage'), 'ResetPasswordPage')
const PricingPage = named(() => import('@/pages/PricingPage'), 'PricingPage')
const DashboardPage = named(() => import('@/pages/DashboardPage'), 'DashboardPage')
const CreditsPage = named(() => import('@/pages/CreditsPage'), 'CreditsPage')
const BillingPage = named(() => import('@/pages/BillingPage'), 'BillingPage')
const ClaimPage = named(() => import('@/pages/ClaimPage'), 'ClaimPage')
const NotFoundPage = named(() => import('@/pages/NotFoundPage'), 'NotFoundPage')
const TermsPage = named(() => import('@/pages/LegalPage'), 'TermsPage')
const PrivacyPage = named(() => import('@/pages/LegalPage'), 'PrivacyPage')
const RefundsPage = named(() => import('@/pages/LegalPage'), 'RefundsPage')
const SettingsPage = named(() => import('@/pages/SettingsPage'), 'SettingsPage')
const ComingSoonPage = named(() => import('@/pages/ComingSoonPage'), 'ComingSoonPage')
const ResearchPage = named(() => import('@/modules/research/ResearchPage'), 'ResearchPage')
const ReportPage = named(() => import('@/modules/research/ReportPage'), 'ReportPage')

const page = (C: LazyExoticComponent<ComponentType>) => (
  <Suspense fallback={<PageLoader />}><C /></Suspense>
)

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/pricing', element: page(PricingPage) },
  { path: '/terms', element: page(TermsPage) },
  { path: '/privacy', element: page(PrivacyPage) },
  { path: '/refunds', element: page(RefundsPage) },
  {
    element: <GuestOnly />,
    children: [
      { path: '/login', element: page(LoginPage) },
      { path: '/register', element: page(RegisterPage) },
      { path: '/forgot-password', element: page(ForgotPasswordPage) },
    ],
  },
  { path: '/reset-password', element: page(ResetPasswordPage) },
  {
    element: <RequireAuth />,
    children: [
      {
        element: page(AppLayout),
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/credits', element: <CreditsPage /> },
          { path: '/billing', element: <BillingPage /> },
          { path: '/claim', element: <ClaimPage /> },
          { path: '/settings', element: <SettingsPage /> },
          { path: '/apps/research', element: <ResearchPage /> },
          { path: '/apps/research/reports/:reportId', element: <ReportPage /> },
          { path: '/apps/:slug', element: <ComingSoonPage /> },
        ],
      },
    ],
  },
  { path: '*', element: page(NotFoundPage) },
])
