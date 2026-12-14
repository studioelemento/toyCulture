import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { TopNoticeBar } from '../components/Header/TopNoticeBar';
import { MainHeader } from '../components/Header/MainHeader';
import { CategoryNav } from '../components/Header/CategoryNav';
import { MobileNavDrawer } from '../components/Header/MobileNavDrawer';
import { CartDrawer } from '../components/Cart/CartDrawer';
import { AuthDrawer } from '../components/Auth/AuthDrawer';
import { Footer } from '../components/Footer/Footer';
import { useCart } from '../context/CartContext';
import { CheckCircle, AlertCircle } from 'lucide-react';

export const MainLayout = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { toastMessage } = useCart();

  return (
    <div className="min-h-screen flex flex-col bg-toyBg text-toyText-primary font-sans relative overflow-x-hidden">
      {/* Toast Notification Popup */}
      {toastMessage && (
        <div className="fixed bottom-6 left-6 right-6 sm:left-auto sm:right-6 sm:max-w-md z-[100] bg-toyNavy text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-toyOrange/40 animate-slideUp pointer-events-none">
          <CheckCircle size={18} className="text-toyGreen flex-shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Header Stack */}
      <TopNoticeBar />
      <MainHeader onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />
      <CategoryNav />

      {/* Mobile Menu Drawer */}
      <MobileNavDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      {/* Global Slide-Over Cart Drawer */}
      <CartDrawer />

      {/* Global Slide-Over Auth Drawer */}
      <AuthDrawer />

      {/* Main Page Viewport */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Site Footer */}
      <Footer />
    </div>
  );
};
