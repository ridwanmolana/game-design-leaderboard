"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface Student {
  id: string;
  student_name: string;
  student_code: string;
  class_id: string;
  classes?: {
    class_name: string;
  };
}

interface ScoreTransaction {
  id: string;
  score_amount: number;
  reason: string;
  created_at: string;
}

export default function TrainerDashboard() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<{ id: string; class_name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Tabs State
  const [activeTab, setActiveTab] = useState<'individual' | 'batch'>('individual');

  // Batch Mode State
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [batchInputs, setBatchInputs] = useState<Record<string, { points: string; reason: string }>>({});
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  
  // Score Input State
  const [points, setPoints] = useState<number>(0);
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // History State
  const [transactions, setTransactions] = useState<ScoreTransaction[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [broadcastChannel, setBroadcastChannel] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    const { data: studentData } = await supabase
      .from('students')
      .select('*, classes(class_name)')
      .order('student_name');
      
    const { data: classData } = await supabase
      .from('classes')
      .select('*')
      .order('class_name');
    
    if (studentData) setStudents(studentData);
    if (classData) setClasses(classData);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    
    const channel = supabase.channel('leaderboard-updates');
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setBroadcastChannel(channel);
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleOpenScoreModal = (student: Student) => {
    setSelectedStudent(student);
    setPoints(0);
    setReason('');
    setIsModalOpen(true);
  };

  const handleOpenHistoryModal = async (student: Student) => {
    setSelectedStudent(student);
    setIsHistoryModalOpen(true);
    setLoadingHistory(true);
    
    const { data } = await supabase
      .from('score_transactions')
      .select('id, score_amount, reason, created_at')
      .eq('student_id', student.id)
      .order('created_at', { ascending: false });
      
    if (data) setTransactions(data);
    setLoadingHistory(false);
  };

  const handleDeleteScore = async (transactionId: string) => {
    if (!window.confirm('Yakin ingin menghapus skor ini?')) return;
    
    const { data, error } = await supabase
      .from('score_transactions')
      .delete()
      .eq('id', transactionId)
      .select();
      
    if (error) {
      alert('Gagal menghapus skor: ' + error.message);
    } else if (!data || data.length === 0) {
      alert('Gagal menghapus skor: Ditolak oleh sistem keamanan database (RLS). Anda mungkin tidak memiliki izin untuk menghapus data ini.');
    } else {
      setTransactions(transactions.filter(t => t.id !== transactionId));
      if (broadcastChannel) {
        await broadcastChannel.send({
          type: 'broadcast',
          event: 'score_updated',
          payload: { transactionId }
        });
      }
    }
  };

  const handleBatchInputChange = (studentId: string, field: 'points' | 'reason', value: string) => {
    setBatchInputs(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value
      }
    }));
  };

  const handleSubmitBatch = async () => {
    const transactionsToInsert = Object.entries(batchInputs)
      .filter(([_, input]) => input.points !== '' && Number(input.points) !== 0)
      .map(([studentId, input]) => ({
        student_id: studentId,
        score_amount: Number(input.points),
        reason: input.reason || 'Poin Kelas'
      }));

    if (transactionsToInsert.length === 0) {
      alert('Tidak ada poin yang diisi.');
      return;
    }

    setIsSubmittingBatch(true);
    const { data: userData } = await supabase.auth.getUser();
    const trainerId = userData.user?.id;

    const payload = transactionsToInsert.map(t => ({
      ...t,
      trainer_id: trainerId
    }));

    const { error } = await supabase
      .from('score_transactions')
      .insert(payload);

    setIsSubmittingBatch(false);

    if (error) {
      alert('Gagal menambahkan poin massal: ' + error.message);
    } else {
      if (broadcastChannel) {
        await broadcastChannel.send({
          type: 'broadcast',
          event: 'score_updated',
          payload: { batch: true }
        });
      }
      alert('Poin massal berhasil ditambahkan!');
      setBatchInputs({});
    }
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    
    setIsSubmitting(true);

    const { data: userData } = await supabase.auth.getUser();
    const trainerId = userData.user?.id;

    const { error } = await supabase
      .from('score_transactions')
      .insert([
        {
          student_id: selectedStudent.id,
          trainer_id: trainerId,
          score_amount: points,
          reason: reason
        }
      ]);

    setIsSubmitting(false);

    if (error) {
      alert('Gagal menambahkan poin: ' + error.message);
    } else {
      // Broadcast custom event agar leaderboard terupdate secara realtime tanpa harus set replication DB
      if (broadcastChannel) {
        await broadcastChannel.send({
          type: 'broadcast',
          event: 'score_updated',
          payload: { student_id: selectedStudent.id }
        });
      }
      
      setIsModalOpen(false);
      alert('Poin berhasil ditambahkan!');
    }
  };

  // Filter students by name or code
  const filteredStudents = students.filter(s => 
    s.student_name.toLowerCase().includes(search.toLowerCase()) || 
    s.student_code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Input Poin Siswa</h1>
        <p className="text-sm text-gray-500 mt-1">Kelola skor siswa secara individu atau per kelas.</p>
      </div>

      <div className="flex border-b border-gray-200 mb-6">
        <button 
          onClick={() => setActiveTab('individual')} 
          className={`py-2 px-4 border-b-2 font-medium text-sm transition-colors ${activeTab === 'individual' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          Per Siswa
        </button>
        <button 
          onClick={() => setActiveTab('batch')}
          className={`py-2 px-4 border-b-2 font-medium text-sm transition-colors ${activeTab === 'batch' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          Per Kelas (Batch)
        </button>
      </div>

      {activeTab === 'individual' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="w-full md:w-72 relative">
              <input
                type="text"
                placeholder="Cari nama atau kode siswa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full border border-gray-300 rounded-xl py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
              />
              <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-sm border-b border-gray-200">
              <th className="p-4 font-medium">Nama Siswa</th>
              <th className="p-4 font-medium">Kelas</th>
              <th className="p-4 font-medium text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={3} className="p-8 text-center text-gray-500">Memuat data siswa...</td></tr>
            ) : filteredStudents.length === 0 ? (
              <tr><td colSpan={3} className="p-8 text-center text-gray-500">Siswa tidak ditemukan.</td></tr>
            ) : (
              filteredStudents.map((student) => (
                <tr key={student.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                  <td className="p-4">
                    <div className="font-medium text-gray-900">{student.student_name}</div>
                    <div className="text-xs text-gray-500 font-mono mt-0.5">{student.student_code}</div>
                  </td>
                  <td className="p-4 text-gray-600">
                    {student.classes?.class_name || '-'}
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                      <button
                        onClick={() => handleOpenHistoryModal(student)}
                        className="w-full sm:w-auto text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 font-medium px-3 py-1.5 rounded-lg text-sm transition-colors border border-transparent hover:border-indigo-100"
                      >
                        Riwayat
                      </button>
                      <button
                        onClick={() => handleOpenScoreModal(student)}
                        className="w-full sm:w-auto bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium px-4 py-1.5 rounded-lg text-sm transition-colors border border-indigo-200"
                      >
                        Beri Poin
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
          </div>
        </div>
      )}

      {activeTab === 'batch' && (
        <div className="space-y-6">
          <div className="w-full md:w-72">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Pilih Kelas</label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full border border-gray-300 rounded-xl py-2 px-4 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow bg-white"
            >
              <option value="">-- Pilih Kelas --</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>{cls.class_name}</option>
              ))}
            </select>
          </div>

          {selectedClassId && (
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-600 text-sm border-b border-gray-200">
                      <th className="p-4 font-medium w-1/3">Nama Siswa</th>
                      <th className="p-4 font-medium w-1/4">Poin (Angka)</th>
                      <th className="p-4 font-medium">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.filter(s => s.class_id === selectedClassId).length === 0 ? (
                       <tr><td colSpan={3} className="p-8 text-center text-gray-500">Tidak ada siswa di kelas ini.</td></tr>
                    ) : (
                      students.filter(s => s.class_id === selectedClassId).map(student => (
                        <tr key={student.id} className="border-b border-gray-100 hover:bg-gray-50/50">
                          <td className="p-4">
                            <div className="font-medium text-gray-900">{student.student_name}</div>
                            <div className="text-xs text-gray-500 font-mono mt-0.5">{student.student_code}</div>
                          </td>
                          <td className="p-4">
                            <input
                              type="number"
                              className="w-full border border-gray-300 rounded-lg p-2 text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-500"
                              placeholder="0"
                              value={batchInputs[student.id]?.points || ''}
                              onChange={(e) => handleBatchInputChange(student.id, 'points', e.target.value)}
                            />
                          </td>
                          <td className="p-4">
                            <input
                              type="text"
                              className="w-full border border-gray-300 rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                              placeholder="Keterangan..."
                              value={batchInputs[student.id]?.reason || ''}
                              onChange={(e) => handleBatchInputChange(student.id, 'reason', e.target.value)}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
                <button
                  onClick={handleSubmitBatch}
                  disabled={isSubmittingBatch || students.filter(s => s.class_id === selectedClassId).length === 0}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-6 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
                >
                  {isSubmittingBatch ? 'Menyimpan...' : 'Simpan Semua Poin'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Input Score */}
      {isModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all">
            <div className="p-6 border-b border-gray-100 bg-gray-50">
              <h2 className="text-xl font-bold text-gray-900">Beri Poin</h2>
              <p className="text-sm text-gray-500 mt-1">Siswa: <span className="font-semibold text-indigo-600">{selectedStudent.student_name}</span></p>
            </div>
            
            <form onSubmit={handleSubmitScore} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Jumlah Poin</label>
                <input
                  type="number"
                  required
                  className="w-full border border-gray-300 rounded-lg p-3 text-lg font-mono font-bold text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
                  placeholder="Misal: 10"
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Keterangan / Aktivitas</label>
                <textarea
                  required
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow resize-none"
                  placeholder="Misal: Menyelesaikan modul 1 dengan sangat baik..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                ></textarea>
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-5 py-2 rounded-lg font-medium transition-colors shadow-sm"
                >
                  {isSubmitting ? 'Memproses...' : 'Simpan Poin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal History Skor */}
      {isHistoryModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden transform transition-all flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Riwayat Skor</h2>
                <p className="text-sm text-gray-500 mt-1">Siswa: <span className="font-semibold text-indigo-600">{selectedStudent.student_name}</span></p>
              </div>
              <button onClick={() => setIsHistoryModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              {loadingHistory ? (
                <div className="text-center py-8 text-gray-500">Memuat riwayat...</div>
              ) : transactions.length === 0 ? (
                <div className="text-center py-8 text-gray-500">Belum ada riwayat poin untuk siswa ini.</div>
              ) : (
                <div className="space-y-4">
                  {transactions.map(t => (
                    <div key={t.id} className="flex justify-between items-center p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`font-bold font-mono ${t.score_amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {t.score_amount > 0 ? '+' : ''}{t.score_amount}
                          </span>
                          <span className="text-xs text-gray-400">{new Date(t.created_at).toLocaleDateString('id-ID')}</span>
                        </div>
                        <p className="text-sm text-gray-700 mt-1">{t.reason}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteScore(t.id)}
                        className="text-red-500 hover:text-red-700 text-sm font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
