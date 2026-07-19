"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface ProfileData {
  id: string;
  name?: string;
  email?: string;
  role: string;
}

export default function TrainersAdminPage() {
  const [profiles, setProfiles] = useState<ProfileData[]>([]);
  const [loading, setLoading] = useState(true);
  
  // State Edit Role & Name
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({ name: '', role: '' });
  const [isUpdating, setIsUpdating] = useState(false);

  // State Create Trainer
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signUpData, setSignUpData] = useState({
    email: '',
    password: '',
    name: '',
    role: 'trainer'
  });

  const fetchData = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('role');
    
    if (data) setProfiles(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateProfile = async (id: string) => {
    if (!editData.role) return;
    setIsUpdating(true);

    const { error } = await supabase
      .from('profiles')
      .update({ role: editData.role, name: editData.name })
      .eq('id', id);

    setIsUpdating(false);

    if (error) {
      alert('Gagal mengubah data: ' + error.message);
    } else {
      setEditingId(null);
      fetchData();
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm("Perhatian: Mendaftarkan user baru dari sisi client (browser) akan menyebabkan Anda secara otomatis TER-LOGOUT dari akun Admin ini. Anda harus login kembali setelahnya. Apakah Anda yakin ingin melanjutkan?")) {
      return;
    }
    
    setIsSubmitting(true);

    const { data, error } = await supabase.auth.signUp({
      email: signUpData.email,
      password: signUpData.password,
    });

    if (error) {
      alert('Gagal mendaftar: ' + error.message);
      setIsSubmitting(false);
      return;
    }

    if (data.user) {
      // Tunggu sebentar untuk trigger supabase backend membuat profil
      await new Promise(r => setTimeout(r, 1500));
      // Update data tambahan (nama & role)
      await supabase.from('profiles').update({ 
        name: signUpData.name, 
        role: signUpData.role 
      }).eq('id', data.user.id);
    }

    setIsSubmitting(false);
    setIsModalOpen(false);
    alert('User berhasil dibuat! Karena limitasi Supabase Auth di client, Anda sekarang telah keluar (logout) dari akun Anda. Silakan login kembali.');
    window.location.href = '/login';
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manajemen Hak Akses</h1>
          <p className="text-sm text-gray-500 mt-1">Mengatur siapa yang menjadi Trainer atau Admin.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm flex items-center gap-2"
        >
          <span>+</span> Buat Akun Baru
        </button>
      </div>

      <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-sm border-b border-gray-200">
              <th className="p-4 font-medium">Informasi Pengguna</th>
              <th className="p-4 font-medium">Role Saat Ini</th>
              <th className="p-4 font-medium w-48 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={3} className="p-8 text-center text-gray-500">Memuat data...</td></tr>
            ) : profiles.length === 0 ? (
              <tr><td colSpan={3} className="p-8 text-center text-gray-500">Belum ada data profil pengguna.</td></tr>
            ) : (
              profiles.map((profile) => (
                <tr key={profile.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                  <td className="p-4">
                    {editingId === profile.id ? (
                      <input
                        type="text"
                        className="border border-gray-300 rounded-lg p-1.5 text-sm w-full mb-1"
                        value={editData.name}
                        placeholder="Nama Pengguna"
                        onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                      />
                    ) : (
                      <div className="font-medium text-gray-900">{profile.name || profile.email || 'Pengguna Tanpa Nama'}</div>
                    )}
                    <div className="text-xs text-gray-400 font-mono mt-0.5">ID: {profile.id.substring(0, 8)}...</div>
                  </td>
                  <td className="p-4">
                    {editingId === profile.id ? (
                      <select
                        className="border border-gray-300 rounded-lg p-1.5 text-sm outline-none bg-white shadow-sm"
                        value={editData.role}
                        onChange={(e) => setEditData({ ...editData, role: e.target.value })}
                      >
                        <option value="public">public</option>
                        <option value="trainer">trainer</option>
                        <option value="admin">admin</option>
                      </select>
                    ) : (
                      <span className={`px-2.5 py-1 rounded-md text-xs font-semibold tracking-wide ${
                        profile.role === 'admin' ? 'bg-red-100 text-red-700 border border-red-200' : 
                        profile.role === 'trainer' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' : 
                        'bg-gray-100 text-gray-600 border border-gray-200'
                      }`}>
                        {(profile.role || 'public').toUpperCase()}
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-center">
                    {editingId === profile.id ? (
                      <div className="flex justify-center items-center gap-2">
                        <button
                          onClick={() => handleUpdateProfile(profile.id)}
                          disabled={isUpdating}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
                        >
                          Simpan
                        </button>
                        <button onClick={() => setEditingId(null)} className="text-gray-500 hover:text-gray-700 text-sm font-medium px-2">Batal</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingId(profile.id);
                          setEditData({ name: profile.name || '', role: profile.role || 'public' });
                        }}
                        className="text-indigo-600 hover:text-indigo-800 text-sm font-medium transition-colors"
                      >
                        Edit Profil
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Pendaftaran User Baru */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all">
            <div className="p-6 border-b border-gray-100 bg-gray-50">
              <h2 className="text-xl font-bold text-gray-900">Buat Akun Baru</h2>
              <p className="text-sm text-red-500 font-medium mt-1">Peringatan: Membuat akun di sini akan mengakhiri sesi Admin Anda saat ini.</p>
            </div>
            
            <form onSubmit={handleSignUp} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
                  placeholder="Nama Trainer/Admin"
                  value={signUpData.name}
                  onChange={(e) => setSignUpData({ ...signUpData, name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
                  placeholder="email@sekolah.com"
                  value={signUpData.email}
                  onChange={(e) => setSignUpData({ ...signUpData, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
                  placeholder="Minimal 6 karakter"
                  value={signUpData.password}
                  onChange={(e) => setSignUpData({ ...signUpData, password: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pilih Role</label>
                <select
                  required
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  value={signUpData.role}
                  onChange={(e) => setSignUpData({ ...signUpData, role: e.target.value })}
                >
                  <option value="trainer">Trainer</option>
                  <option value="admin">Admin</option>
                  <option value="public">Public (Normal)</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors font-medium text-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-5 py-2 rounded-lg font-medium transition-colors shadow-sm text-sm"
                >
                  {isSubmitting ? 'Memproses...' : 'Daftarkan Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
