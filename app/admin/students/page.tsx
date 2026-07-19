"use client";

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import Papa from 'papaparse';

interface Student {
  id: string;
  student_name: string;
  student_code: string;
  class_id: string;
  classes?: {
    class_name: string;
  };
}

interface ClassData {
  id: string;
  class_name: string;
}

export default function StudentsAdminPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    student_name: '',
    student_code: '',
    class_id: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async () => {
    setLoading(true);
    const { data: clsData } = await supabase.from('classes').select('*').order('class_name');
    if (clsData) setClasses(clsData);

    const { data: stdData } = await supabase
      .from('students')
      .select('*, classes(class_name)')
      .order('student_name');
    if (stdData) setStudents(stdData);
    
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditId(null);
    setFormData({ student_name: '', student_code: `STU-${Math.floor(Math.random() * 90000) + 10000}`, class_id: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setIsEditMode(true);
    setEditId(student.id);
    setFormData({
      student_name: student.student_name,
      student_code: student.student_code,
      class_id: student.class_id
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Yakin ingin menghapus siswa ${name}? Semua riwayat poin siswa ini juga akan ikut terhapus.`)) return;
    
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) {
      alert('Gagal menghapus siswa: ' + error.message);
    } else {
      fetchData();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (isEditMode && editId) {
      const { error } = await supabase
        .from('students')
        .update({
          student_name: formData.student_name,
          student_code: formData.student_code,
          class_id: formData.class_id
        })
        .eq('id', editId);
        
      if (error) alert('Gagal update siswa: ' + error.message);
    } else {
      const { error } = await supabase
        .from('students')
        .insert([
          {
            student_name: formData.student_name,
            student_code: formData.student_code,
            class_id: formData.class_id
          }
        ]);
        
      if (error) alert('Gagal menambahkan siswa: ' + error.message);
    }

    setIsSubmitting(false);
    setIsModalOpen(false);
    fetchData();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        setIsSubmitting(true);
        const data = results.data as { student_name: string, class_name: string }[];
        
        let successCount = 0;
        let failCount = 0;

        for (const row of data) {
          if (!row.student_name || !row.class_name) {
            failCount++;
            continue;
          }

          const matchedClass = classes.find(c => c.class_name.toLowerCase() === row.class_name.trim().toLowerCase());
          if (!matchedClass) {
            failCount++;
            continue;
          }

          const studentCode = `STU-${Math.floor(Math.random() * 90000) + 10000}`;

          const { error } = await supabase.from('students').insert([{
            student_name: row.student_name.trim(),
            student_code: studentCode,
            class_id: matchedClass.id
          }]);

          if (error) failCount++;
          else successCount++;
        }

        setIsSubmitting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        alert(`Impor selesai!\nBerhasil: ${successCount}\nGagal/Dilewati: ${failCount}\n\n(Pastikan nama kelas di file CSV persis sama dengan yang ada di sistem)`);
        fetchData();
      },
      error: (error) => {
        alert('Gagal membaca file CSV: ' + error.message);
      }
    });
  };

  const downloadTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8,student_name,class_name\nAndi Pratama,Game Design 101\nBudi Santoso,Game Design 101";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "template_siswa.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manajemen Siswa</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola data siswa beserta kelas mereka.</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <button
            onClick={downloadTemplate}
            className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors shadow-sm text-sm"
          >
            Unduh Template CSV
          </button>
          
          <input 
            type="file" 
            accept=".csv" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isSubmitting || classes.length === 0}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
          >
            <span>↑</span> Import CSV
          </button>
          
          <button
            onClick={handleOpenAdd}
            disabled={classes.length === 0}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
          >
            <span>+</span> Tambah Siswa
          </button>
        </div>
      </div>

      <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-sm border-b border-gray-200">
              <th className="p-4 font-medium">Nama Siswa</th>
              <th className="p-4 font-medium">Kode Siswa</th>
              <th className="p-4 font-medium">Kelas</th>
              <th className="p-4 font-medium w-32 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="p-8 text-center text-gray-500">Memuat data...</td></tr>
            ) : students.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-gray-500">Belum ada data siswa.</td></tr>
            ) : (
              students.map((student) => (
                <tr key={student.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                  <td className="p-4 font-medium text-gray-900">{student.student_name}</td>
                  <td className="p-4 text-gray-600">
                    <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-mono">
                      {student.student_code}
                    </span>
                  </td>
                  <td className="p-4 text-gray-600">{student.classes?.class_name || '-'}</td>
                  <td className="p-4 text-center">
                    <div className="flex justify-center gap-3">
                      <button onClick={() => handleOpenEdit(student)} className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors">Edit</button>
                      <button onClick={() => handleDelete(student.id, student.student_name)} className="text-red-600 hover:text-red-800 text-sm font-medium transition-colors">Hapus</button>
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
              <h2 className="text-xl font-bold text-gray-900">{isEditMode ? 'Edit Siswa' : 'Tambah Siswa Baru'}</h2>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow"
                  placeholder="Masukkan nama lengkap"
                  value={formData.student_name}
                  onChange={(e) => setFormData({ ...formData, student_name: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Kode Siswa</label>
                <input
                  type="text"
                  required
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow bg-gray-50"
                  placeholder="Auto-generated"
                  value={formData.student_code}
                  readOnly={!isEditMode}
                  onChange={(e) => setFormData({ ...formData, student_code: e.target.value })}
                />
                {!isEditMode && <p className="text-xs text-gray-500 mt-1">Kode otomatis di-generate untuk pendaftaran baru.</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Kelas</label>
                <select
                  required
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  value={formData.class_id}
                  onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
                >
                  <option value="" disabled>Pilih Kelas</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.class_name}</option>
                  ))}
                </select>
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
