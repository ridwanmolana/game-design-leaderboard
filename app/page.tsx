'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

export default function Leaderboard() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // 1. Fetch data awal
  const fetchLeaderboard = async () => {
    setLoading(true);
    const { data } = await supabase.from('leaderboard').select('*').order('total_score', { ascending: false });
    if (data) setStudents(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchLeaderboard();

    // 2. Realtime listener: update otomatis saat ada transaksi baru
    const channel = supabase
      .channel('leaderboard-updates')
      // Fallback: Listen to postgres changes jika replication nyala
      .on('postgres_changes', { event: '*', schema: 'public', table: 'score_transactions' }, () => {
        fetchLeaderboard();
      })
      // Utama: Listen to custom broadcast dari halaman trainer
      .on('broadcast', { event: 'score_updated' }, () => {
        fetchLeaderboard();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white relative overflow-hidden font-sans">
      {/* Background Ornaments */}
      <div className="absolute top-0 inset-x-0 h-64 bg-gradient-to-b from-indigo-900/20 to-transparent pointer-events-none"></div>
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-indigo-600/10 blur-[100px] rounded-full pointer-events-none"></div>
      <div className="absolute top-1/2 -left-32 w-96 h-96 bg-emerald-600/10 blur-[100px] rounded-full pointer-events-none"></div>

      {/* Header & Nav */}
      <header className="relative z-10 flex justify-between items-center p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="text-xl font-black tracking-tighter flex items-center gap-2">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
            GDC
          </span>
          <span className="text-gray-400 font-medium text-sm">Leaderboard</span>
        </div>
        <Link 
          href="/login" 
          className="text-sm font-medium text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 px-5 py-2.5 rounded-full backdrop-blur-sm border border-white/10 transition-all shadow-[0_0_15px_rgba(255,255,255,0.05)] hover:shadow-[0_0_20px_rgba(255,255,255,0.1)]"
        >
          Login Staff &rarr;
        </Link>
      </header>

      {/* Main Content */}
      <div className="relative z-10 max-w-4xl mx-auto mt-12 px-6 pb-20">
        <div className="text-center mb-16">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-6xl md:text-8xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400 tracking-tight"
          >
            TOP PLAYERS
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-gray-400 text-lg md:text-xl font-light"
          >
            Real-time score tracking for Game Design Camp
          </motion.p>
        </div>
        
        <div className="space-y-4 relative">
          {loading && students.length === 0 ? (
             <div className="text-center py-20 text-gray-500 animate-pulse">Loading Leaderboard...</div>
          ) : (
            <AnimatePresence>
              {students.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((student, index) => {
                const rank = (currentPage - 1) * itemsPerPage + index;
                const isTop3 = rank < 3;
                return (
                  <motion.div 
                    key={student.student_id}
                    layout
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className={`flex items-center justify-between p-5 md:p-6 rounded-2xl border transition-all ${
                      isTop3 
                        ? 'bg-gradient-to-r from-gray-900 to-black border-gray-700 shadow-xl' 
                        : 'bg-black/40 border-gray-800/50 hover:bg-gray-900/50'
                    }`}
                  >
                    <div className="flex items-center gap-6">
                      <div className={`w-12 h-12 flex items-center justify-center rounded-xl font-black text-xl ${
                        rank === 0 ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 shadow-[0_0_15px_rgba(234,179,8,0.2)]' :
                        rank === 1 ? 'bg-gray-300/20 text-gray-300 border border-gray-300/30 shadow-[0_0_15px_rgba(209,213,219,0.2)]' :
                        rank === 2 ? 'bg-orange-600/20 text-orange-500 border border-orange-600/30 shadow-[0_0_15px_rgba(234,88,12,0.2)]' :
                        'bg-gray-800 text-gray-500'
                      }`}>
                        {rank + 1}
                      </div>
                      <div>
                        <h2 className={`text-xl md:text-2xl font-bold tracking-tight ${isTop3 ? 'text-white' : 'text-gray-200'}`}>
                          {student.student_name}
                        </h2>
                        {student.class_name && (
                          <p className="text-gray-500 text-sm mt-1 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                            {student.class_name}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end">
                      <span className={`text-3xl md:text-4xl font-black font-mono tracking-tighter ${
                        rank === 0 ? 'text-yellow-400' :
                        rank === 1 ? 'text-gray-300' :
                        rank === 2 ? 'text-orange-500' :
                        'text-emerald-400'
                      }`}>
                        {student.total_score}
                      </span>
                      <span className="text-gray-500 text-xs font-semibold uppercase tracking-wider mt-1">Points</span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Pagination Controls */}
        {!loading && students.length > itemsPerPage && (
          <div className="mt-10 flex justify-center items-center gap-4">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors border border-white/10"
            >
              <svg className="w-5 h-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="text-gray-400 text-sm font-medium">
              Page <span className="text-white">{currentPage}</span> of <span className="text-white">{Math.ceil(students.length / itemsPerPage)}</span>
            </div>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(students.length / itemsPerPage)))}
              disabled={currentPage === Math.ceil(students.length / itemsPerPage)}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors border border-white/10"
            >
              <svg className="w-5 h-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </main>
  );
}