"use client";

import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useRouter, usePathname } from 'next/navigation';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
    router.push('/login');
  };

  const navLinks = [
    { href: '/admin/students', label: 'Siswa' },
    { href: '/admin/classes', label: 'Kelas' },
    { href: '/admin/trainers', label: 'Trainer & Admin' },
  ];

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Sidebar Navigasi */}
      <aside className="w-64 bg-white border-r border-gray-200 shadow-sm flex flex-col justify-between">
        <div>
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-800 tracking-tight">Admin Dashboard</h2>
          </div>
          
          <nav className="p-4 space-y-2">
            {navLinks.map((link) => {
              const isActive = pathname.startsWith(link.href);
              return (
                <Link 
                  key={link.href}
                  href={link.href} 
                  className={`block px-4 py-3 rounded-lg font-medium transition-colors ${
                    isActive 
                      ? 'bg-indigo-50 text-indigo-700' 
                      : 'hover:bg-gray-50 text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
        
        {/* Footer Sidebar */}
        <div className="p-4 border-t border-gray-200 space-y-2">
          <Link 
            href="/" 
            className="block px-4 py-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
          >
            &larr; Kembali ke Leaderboard
          </Link>
          <button 
            onClick={handleLogout}
            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors font-medium"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Area Konten Utama */}
      <main className="flex-1 overflow-auto bg-gray-50/50 p-8">
        <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-gray-100 min-h-[85vh] p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
