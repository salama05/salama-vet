import React, { useContext, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import Layout from './components/Layout';
import LicenseGuard from './components/LicenseGuard';
import Login from './pages/Login';
import Register from './pages/Register';
import LoadingSpinner from './components/LoadingSpinner';
import ServiceStartupOverlay from './components/ServiceStartupOverlay';

// Lazy load pages
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Products = React.lazy(() => import('./pages/Products'));
const Suppliers = React.lazy(() => import('./pages/Suppliers'));
const Customers = React.lazy(() => import('./pages/Customers'));
const Purchases = React.lazy(() => import('./pages/Purchases'));
const Sales = React.lazy(() => import('./pages/Sales'));
const Treatments = React.lazy(() => import('./pages/Treatments'));
const Inventory = React.lazy(() => import('./pages/Inventory'));
const OpeningStock = React.lazy(() => import('./pages/OpeningStock'));
const ConsumedProducts = React.lazy(() => import('./pages/ConsumedProducts'));
const Appointments = React.lazy(() => import('./pages/Appointments'));
const Analysis = React.lazy(() => import('./pages/Analysis'));
const VerifyEmail = React.lazy(() => import('./pages/VerifyEmail'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = React.lazy(() => import('./pages/ResetPassword'));
const LicenseManager = React.lazy(() => import('./pages/LicenseManager'));

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useContext(AuthContext)!;
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" />;
  return <>{children}</>;
};

function App() {
  return (
    <LicenseGuard>
      <ServiceStartupOverlay />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email/:token" element={
          <Suspense fallback={<LoadingSpinner />}>
            <VerifyEmail />
          </Suspense>
        } />
        <Route path="/forgot-password" element={
          <Suspense fallback={<LoadingSpinner />}>
            <ForgotPassword />
          </Suspense>
        } />
        <Route path="/reset-password/:token" element={
          <Suspense fallback={<LoadingSpinner />}>
            <ResetPassword />
          </Suspense>
        } />

        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={
            <Suspense fallback={<LoadingSpinner />}>
              <Dashboard />
            </Suspense>
          } />
          <Route path="products" element={
            <Suspense fallback={<LoadingSpinner />}>
              <Products />
            </Suspense>
          } />
          <Route path="purchases" element={
            <Suspense fallback={<LoadingSpinner />}>
              <Purchases />
            </Suspense>
          } />
          <Route path="treatments" element={
            <Suspense fallback={<LoadingSpinner />}>
              <Treatments />
            </Suspense>
          } />
          <Route path="sales" element={
            <Suspense fallback={<LoadingSpinner />}>
              <Sales />
            </Suspense>
          } />
          <Route path="suppliers" element={
            <Suspense fallback={<LoadingSpinner />}>
              <Suppliers />
            </Suspense>
          } />
          <Route path="customers" element={
            <Suspense fallback={<LoadingSpinner />}>
              <Customers />
            </Suspense>
          } />
          <Route path="inventory" element={
            <Suspense fallback={<LoadingSpinner />}>
              <Inventory />
            </Suspense>
          } />
          <Route path="opening-stock" element={
            <Suspense fallback={<LoadingSpinner />}>
              <OpeningStock />
            </Suspense>
          } />
          <Route path="consumed-products" element={
            <Suspense fallback={<LoadingSpinner />}>
              <ConsumedProducts />
            </Suspense>
          } />
          <Route path="appointments" element={
            <Suspense fallback={<LoadingSpinner />}>
              <Appointments />
            </Suspense>
          } />
          <Route path="analysis" element={
            <Suspense fallback={<LoadingSpinner />}>
              <Analysis />
            </Suspense>
          } />
          <Route path="license-management" element={
            <Suspense fallback={<LoadingSpinner />}>
              <LicenseManager />
            </Suspense>
          } />
        </Route>
      </Routes>
    </LicenseGuard>
  );
}

export default App;
