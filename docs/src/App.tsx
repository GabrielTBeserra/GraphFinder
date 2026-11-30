import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { LangProvider } from './i18n';
import Landing from './pages/Landing';
import ClientDocPage from './pages/ClientDocPage';
import ServerManualPage from './pages/ServerManualPage';
import ToolsPage from './pages/ToolsPage';
import NotFound from './pages/NotFound';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <div className="noise-overlay" aria-hidden="true" />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/pt" element={<Landing />} />
        <Route path="/docs/client" element={<Navigate to="/docs/client/overview" replace />} />
        <Route path="/pt/docs/client" element={<Navigate to="/pt/docs/client/overview" replace />} />
        <Route path="/docs/client/:slug" element={<ClientDocPage />} />
        <Route path="/pt/docs/client/:slug" element={<ClientDocPage />} />
        <Route path="/docs/server" element={<ServerManualPage />} />
        <Route path="/pt/docs/server" element={<ServerManualPage />} />
        <Route path="/tools" element={<ToolsPage />} />
        <Route path="/pt/tools" element={<ToolsPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <LangProvider>
      <AppRoutes />
    </LangProvider>
  );
}
