import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { Navigation } from './Navigation';
import { Button } from './../common/Button';
import { XMarkIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';
import { Modal } from './../common/Modal';

export const DashboardLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sidebarOpen) setSidebarOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [sidebarOpen]);

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [sidebarOpen]);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const closeSidebar = () => setSidebarOpen(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setShowLogoutModal(false);
      showToast('Logged out successfully', 'success');
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    /* ✅ Outer wrapper: flex column + min-h-screen → footer pins to bottom on short pages */
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-900 via-gray-800 to-black">

      {/* Header — sticky at top of scroll */}
      <Header onMenuToggle={toggleSidebar} />

      {/* Sidebar — fixed, out of flow */}
      <aside
        className={`
          fixed top-16 bottom-0 left-0 z-30 w-72
          bg-gray-900/95 backdrop-blur-sm border-r border-gray-800
          transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          flex flex-col shadow-2xl
        `}
      >
        <Button
          onClick={closeSidebar}
          className="md:hidden absolute top-4 right-4 z-50 p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-all"
          aria-label="Close menu"
          variant="glass-grey"
        >
          <XMarkIcon className="w-6 h-6" />
        </Button>

        <div className="flex-1 min-h-0 overflow-y-auto pt-4 px-3 pb-3">
          <Navigation onItemClick={closeSidebar} />
        </div>

        <div className="flex-shrink-0 p-4 border-t border-gray-800">
          <div className="flex items-center gap-3 text-sm">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500/20 to-blue-500/20 rounded-full flex items-center justify-center border border-green-500/30 flex-shrink-0">
              <span className="text-green-400 font-semibold text-sm">
                {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">
                {user?.fullName || 'User'}
              </p>
              <p className="text-gray-500 text-xs truncate">
                {user?.email || 'user@email.com'}
              </p>
            </div>
            <button
              onClick={() => setShowLogoutModal(true)}
              className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all flex-shrink-0"
              title="Logout"
            >
              <ArrowRightOnRectangleIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* ✅ MAIN: flex-1 so it stretches, md:ml-72 for the fixed sidebar, pt-16 for the fixed header */}
      <main className="flex-1 md:ml-72 pt-16">
        <div className="p-4 md:p-6">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>

      {/* ✅ FOOTER: sibling of <main>, offset by sidebar on desktop.
          As a flex child of the min-h-screen column, it sits at the very bottom
          on short pages, and below the content on long pages. */}
      <div className="md:ml-72">
        <Footer />
      </div>

      {/* Logout Confirmation Modal */}
      <Modal
        isOpen={showLogoutModal}
        onClose={() => !isLoggingOut && setShowLogoutModal(false)}
        showCloseButton={false}
        size="sm"
        closeOnOverlayClick={!isLoggingOut}
        className="!bg-[#141824] !rounded-xl border border-slate-700/60 shadow-2xl"
      >
        <div className="py-3 text-center">
          {/* Warning Icon Badge */}
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10">
            <svg
              className="h-5 w-5 text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>

          <h3 className="text-lg font-semibold text-white">
            Confirm Logout
          </h3>
          <p className="mt-1.5 text-sm text-slate-400">
            Are you sure you want to log out?
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <Button
              type="button"
              variant="glass-grey"
              onClick={() => setShowLogoutModal(false)}
              disabled={isLoggingOut}
              className="justify-center px-5"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="glass-red"
              onClick={handleConfirmLogout}
              isLoading={isLoggingOut}
              className="justify-center px-5"
            >
              Confirm Logout
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default DashboardLayout;