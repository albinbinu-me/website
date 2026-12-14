import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import { logout } from './slices/authSlice';

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const App = () => {
  const dispatch = useDispatch();
  const { pathname } = useLocation();

  useEffect(() => {
    const expirationTime = localStorage.getItem('expirationTime');
    if (expirationTime) {
      const currentTime = new Date().getTime();
      if (currentTime > expirationTime) {
        dispatch(logout());
      }
    }
  }, [dispatch]);

  const usesSelfContainer =
    pathname === '/' ||
    pathname.startsWith('/products') ||
    pathname.startsWith('/product/') ||
    pathname.startsWith('/search/') ||
    pathname.startsWith('/page/') ||
    pathname.startsWith('/offers') ||
    pathname.startsWith('/gallery') ||
    pathname.startsWith('/help') ||
    pathname.startsWith('/contact');

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f4ec] text-[#1e1b16]">
      <ToastContainer position="top-right" autoClose={3000} />
      <Header />
      <main id="main-content" className="flex-1">
        {usesSelfContainer ? (
          <Outlet />
        ) : (
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        )}
      </main>
      <Footer />
      <FloatingWhatsApp />
    </div>
  );
};

export default App;
