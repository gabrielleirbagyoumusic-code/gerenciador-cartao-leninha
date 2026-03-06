import React from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Home as HomeIcon, Users, FileText, CreditCard, Send, Download } from 'lucide-react';
import { cn } from './lib/utils';
import Home from './pages/Home';
import Envios from './pages/Envios';
import Pessoas from './pages/Pessoas';
import Faturas from './pages/Faturas';
import FaturaDetalhes from './pages/FaturaDetalhes';
import Cartoes from './pages/Cartoes';

function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  const navItems = [
    { name: 'Home', path: '/', icon: HomeIcon },
    { name: 'Envios', path: '/envios', icon: Send },
    { name: 'Cartões', path: '/cartoes', icon: CreditCard },
    { name: 'Faturas', path: '/faturas', icon: FileText },
    { name: 'Pessoas', path: '/pessoas', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-pink-50/50 flex flex-col font-sans">
      <header className="bg-white border-b border-pink-100 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="w-8"></div> {/* Spacer for centering */}
          <h1 className="text-xl font-semibold text-pink-600 tracking-tight">
            Cartão da Leninha
          </h1>
          <a 
            href="/api/download-source" 
            title="Baixar Código Fonte"
            className="w-8 h-8 flex items-center justify-center text-pink-400 hover:text-pink-600 hover:bg-pink-50 rounded-full transition-colors"
          >
            <Download className="w-5 h-5" />
          </a>
        </div>
      </header>

      <main className="flex-1 max-w-md w-full mx-auto p-4 pb-24">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-pink-100 pb-safe">
        <div className="max-w-md mx-auto flex justify-around p-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || 
                             (item.path !== '/' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.name}
                to={item.path}
                className={cn(
                  "flex flex-col items-center p-2 rounded-xl transition-colors",
                  isActive ? "text-pink-600 bg-pink-50" : "text-gray-400 hover:text-pink-500"
                )}
              >
                <item.icon className="w-6 h-6 mb-1" />
                <span className="text-[10px] font-medium uppercase tracking-wider">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/envios" element={<Envios />} />
          <Route path="/cartoes" element={<Cartoes />} />
          <Route path="/faturas" element={<Faturas />} />
          <Route path="/faturas/:id" element={<FaturaDetalhes />} />
          <Route path="/pessoas" element={<Pessoas />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
