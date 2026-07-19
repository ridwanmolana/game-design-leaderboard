# Product Requirements Document: Leaderboard & Admin System - Game Design Camp

## 1. Ringkasan Proyek
Membangun sistem papan peringkat *realtime* untuk acara *Game Design Camp* dengan pemisahan area antara tampilan publik (*leaderboard*), area input untuk *trainer*, dan area manajemen (*dashboard*) untuk *admin*.

## 2. Struktur Akses & Peran
* **Leaderboard (Publik/Halaman Utama):** Akses baca-saja untuk semua orang. Menampilkan skor secara *realtime* dengan desain minimalis dan animasi halus[cite: 1].
* **Trainer Dashboard (Halaman Khusus):** Area bagi *trainer* untuk memberikan poin kepada siswa. Hanya dapat diakses oleh akun dengan *role* 'trainer' atau 'admin'[cite: 1].
* **Admin Dashboard (Area Rahasia):** Halaman khusus CRUD (Create, Read, Update, Delete) untuk mengelola data siswa, kelas, akun *trainer*, dan akun *admin*[cite: 1].

## 3. Fitur Utama
* **Visualisasi Leaderboard:** Tata letak satu *frame* panoramik yang elegan, statis, dan berfokus pada hierarki skor[cite: 1].
* **Sistem Poin Trainer:** Form *input* terintegrasi yang memicu pembaruan data secara otomatis di layar *leaderboard*[cite: 1].
* **Admin CRUD System:**
    * Manajemen tabel `students` (tambah/hapus siswa)[cite: 1].
    * Manajemen tabel `classes`[cite: 1].
    * Manajemen akun `profiles` (mengatur siapa yang jadi *admin* atau *trainer*)[cite: 1].

## 4. Spesifikasi Teknis & Keamanan
* **Teknologi:** Next.js (App Router), TypeScript, Tailwind CSS, Supabase (`@supabase/supabase-js`)[cite: 1].
* **Validasi Role:** Menggunakan fungsi database `public.get_my_role()` untuk setiap aksi sensitif[cite: 1].
* **RLS (Row Level Security):**
    * **PUBLIC:** Akses baca untuk siswa/umum[cite: 1].
    * **TRAINER:** Akses tulis ke `score_transactions`[cite: 1].
    * **ADMIN:** Akses penuh (CRUD) ke seluruh tabel yang ditentukan dalam kebijakan RLS[cite: 1].

## 5. Panduan Desain (Vibe)
* **Pemisahan Halaman:** Hindari menumpuk tombol edit/hapus di halaman *leaderboard* utama agar tetap terlihat seperti papan skor profesional[cite: 1].
* **Kebersihan Antarmuka:** Gunakan modal atau halaman terpisah untuk fungsi Admin/Trainer guna menjaga estetika *leaderboard* tetap bersih dan elegan[cite: 1].