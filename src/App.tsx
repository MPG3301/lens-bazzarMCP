import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { SiteHeader } from './components/layout/SiteHeader';
import { SiteFooter } from './components/layout/SiteFooter';
import { CartDrawer } from './components/layout/CartDrawer';
import { CompareBar } from './components/layout/CompareBar';
import { ToastContainer } from './components/ui/ToastContainer';

import { HomePage } from './pages/HomePage';
import { CataloguePage } from './pages/CataloguePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { BrandsDirectoryPage } from './pages/BrandsDirectoryPage';
import { BrandDetailPage } from './pages/BrandDetailPage';
import { CategoryPage } from './pages/CategoryPage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { BusinessRegisterPage } from './pages/BusinessRegisterPage';
import { OptomNetworkPage } from './pages/OptomNetworkPage';
import { InviteRegisterPage } from './pages/InviteRegisterPage';
import { LoginPage } from './pages/LoginPage';
import { PortalPage } from './pages/PortalPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { PolicyPage } from './pages/PolicyPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StoreProvider>
          <BrowserRouter>
            <ScrollToTop />
            <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#10283F]">
              <SiteHeader />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/catalogue" element={<CataloguePage />} />
                  <Route path="/brands" element={<BrandsDirectoryPage />} />
                  <Route path="/brands/:slug" element={<BrandDetailPage />} />
                  <Route path="/categories/:slug" element={<CategoryPage />} />
                  <Route path="/products/:slug" element={<ProductDetailPage />} />
                  <Route path="/search" element={<SearchResultsPage />} />
                  <Route path="/register/business" element={<BusinessRegisterPage />} />
                  <Route path="/optom-network" element={<OptomNetworkPage />} />
                  <Route path="/register/invite" element={<InviteRegisterPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/portal" element={<PortalPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
                  <Route path="/terms" element={<PolicyPage type="terms" />} />
                  <Route path="/shipping-policy" element={<PolicyPage type="shipping" />} />
                  <Route path="/returns-policy" element={<PolicyPage type="returns" />} />
                  <Route path="*" element={<HomePage />} />
                </Routes>
              </main>
              <SiteFooter />
              <CartDrawer />
              <CompareBar />
              <ToastContainer />
            </div>
          </BrowserRouter>
        </StoreProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
