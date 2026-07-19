"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface ClassData {
  id: string;
  class_name: string;
}

export default function ClassesAdminPage() {
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    class_name: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('classes')
      .select('*')
      .order('class_name');
    
    if (data) setClasses(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditId(null);
    setFormData({ class_name: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cls: ClassData) => {
    setIsEditMode(true);
    setEditId(cls.id);
    setFormData({ class_name: cls.class_name });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Yakin ingin menghapus kelas ${name}? Jika ada siswa di kelas ini, pastikan mereka dipindah terlebih dahulu atau penghapusan mungkin gagal/menghapus data siswa.`)) return;
    
    const { error } = await supabase.from('classes').delete().eq('id', id);
    if (error) {
      alert('Gagal menghapus kelas: ' + error.message);
    } else {
      fetchData();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (isEditMode && editId) {
      const { error } = await supabase
        .from('classes')
        .update({ class_name: formData.class_name })
        .eq('id', editId);

      if (error) alert('Gagal mengubah kelas: ' + error.message);
    } else {
      const { error } = await supabase
        .from('classes')
        .insert([{ class_name: formData.class_name }]);

      if (error) alert('Gagal menambahkan kelas: ' + error.message);
    }

    setIsSubmitting(false);
    setIsModalOpen(false);
    fetchData();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manajemen Kelas</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola data kelas yang tersedia.</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm flex items-center gap-2"
        >
          <span>+</span> Tambah Kelas
        </button>
      </div>

      <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-sm border-b border-gray-200">
              <th className="p-4 font-medium">Nama Kelas</th>
              <th className="p-4 font-medium w-32 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={2} className="p-8 text-center text-gray-500">Memuat data...</td></tr>
            ) : classes.length === 0 ? (
              <tr><td colSpan={2} className="p-8 text-center text-gray-500">Belum ada data kelas.</td></tr>
            ) : (
              classes.map((cls) => (
                <tr key={cls.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                  <td className="p-4 font-medium text-gray-900">{cls.class_name}</td>
                  <td className="p-4 text-center">
                    <div className="flex justify-center gap-3">
                      <button onClick={() => handleOpenEdit(cls)} className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors">Edit</button>
                      <button onClick={() => handleDelete(cls.id, cls.class_name)} className="text-red-600 hover:text-red-800 text-sm font-medium transition-colors">Hapus</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">{isEditMode ? 'Edit Kelas' : 'Tambah Kelas Baru'}</h2>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Nama Kelas</label>
                <input
                  type="text"
                  required
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
                  placeholder="Misal: Game Design 101"
                  value={formData.class_name}
                  onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                />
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
                  {isSubmitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
