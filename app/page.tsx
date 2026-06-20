'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Key, 
  Smartphone, 
  Send, 
  LogOut, 
  History, 
  CheckCircle2, 
  Clock, 
  RefreshCw, 
  AlertTriangle, 
  ChevronRight, 
  Zap, 
  ShieldAlert,
  HelpCircle,
  Sparkles,
  Copy,
  Check
} from 'lucide-react';
import { getOrCreateDeviceId } from '@/lib/fingerprint';
import { useToast } from '@/components/Toast';
import ParticlesBackground from '@/components/ParticlesBackground';

// Deklarasi tipe data untuk riwayat aktivitas
interface ActivityLog {
  id: string;
  timestamp: string;
  action: string;
  device: string;
  key: string;
  status: 'SUCCESS' | 'FAILED';
  details?: string;
}

export default function MainPage() {
  const toast = useToast();
  
  // State manajemen halaman ("login" | "dashboard" | "error")
  const [viewState, setViewState] = useState<'login' | 'dashboard' | 'error'>('login');
  
  // State data autentikasi & form
  const [deviceId, setDeviceId] = useState<string>('');
  const [premiumKey, setPremiumKey] = useState<string>('');
  const [verificationData, setVerificationData] = useState<any>(null);
  
  // State interaktif / wizard aktivasi
  const [userEmail, setUserEmail] = useState<string>('');
  const [lastSentEmail, setLastSentEmail] = useState<string>('');
  const [activationStep, setActivationStep] = useState<number>(1);
  const [verificationLink, setVerificationLink] = useState<string>('');
  
  const [loading, setLoading] = useState<boolean>(false);
  const [sendingActivation, setSendingActivation] = useState<boolean>(false);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [showLogsMobile, setShowLogsMobile] = useState<boolean>(false);

  // Load awal data Device ID dan Riwayat dari LocalStorage
  useEffect(() => {
    // Jalankan render setelah mount untuk menghindari hydration mismatch
    const generatedId = getOrCreateDeviceId();
    const savedLogs = localStorage.getItem('syall_activity_logs');
    const savedSession = localStorage.getItem('syall_premium_session');

    setTimeout(() => {
      setDeviceId(generatedId);

      if (savedLogs) {
        try {
          setActivityLogs(JSON.parse(savedLogs));
        } catch (e) {
          console.error('Gagal parsing activity logs dari storage', e);
        }
      }

      if (savedSession) {
        try {
          const session = JSON.parse(savedSession);
          setPremiumKey(session.key);
          setVerificationData(session.data);
          setViewState('dashboard');
        } catch {
          // Abaikan jika corrupt
        }
      }
    }, 0);
  }, []);

  // Fungsi untuk menyimpan riwayat baru
  const addActivityLog = (action: string, status: 'SUCCESS' | 'FAILED', details?: string) => {
    const newLog: ActivityLog = {
      id: Math.random().toString(36).substring(2, 9).toUpperCase(),
      timestamp: new Date().toLocaleString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }),
      action,
      device: deviceId,
      key: premiumKey || '-',
      status,
      details
    };

    const updatedLogs = [newLog, ...activityLogs].slice(0, 20); // Simpan maksimal 20 riwayat terakhir
    setActivityLogs(updatedLogs);
    localStorage.setItem('syall_activity_logs', JSON.stringify(updatedLogs));
  };

  // Handler Verifikasi Key Premium
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!premiumKey.trim()) {
      toast.warning('Silakan masukkan Key Premium Anda terlebih dahulu.');
      return;
    }

    setLoading(true);
    const loadingToastId = toast.loading('Sedang memverifikasi Key Premium...');

    try {
      // Panggil proxy API internal server-side
      const response = await fetch(`/api/alight-motion/am-verif?device=${encodeURIComponent(deviceId)}&key=${encodeURIComponent(premiumKey.trim())}`, {
        method: 'GET',
      });

      const resData = await response.json();
      toast.dismiss(loadingToastId);

      if (!response.ok) {
        // Dekodifikasi pesan error sesuai spesifikasi penanganan kesalahan
        let errorMsg = resData.error || 'Terjadi kesalahan sistem';
        if (response.status === 400) errorMsg = 'Key tidak ditemukan';
        else if (response.status === 401) errorMsg = 'Key kadaluarsa';
        else if (response.status === 403) errorMsg = 'Akses ditolak';
        else if (response.status === 500) errorMsg = 'Server error, coba beberapa saat lagi';

        addActivityLog('Verifikasi Key Premium', 'FAILED', errorMsg);
        toast.error(errorMsg);
        
        // Alihkan ke halaman error / expired
        setViewState('error');
        setLoading(false);
        return;
      }

      // Verifikasi Sukses
      toast.success('Verifikasi Sukses! Selamat datang di SYALL Premium.');
      setVerificationData(resData);
      
      // Simpan session agar persisten saat refresh
      localStorage.setItem('syall_premium_session', JSON.stringify({
        key: premiumKey.trim(),
        data: resData
      }));

      addActivityLog('Verifikasi Key Premium', 'SUCCESS', 'Key terverifikasi aktif');
      setViewState('dashboard');
    } catch (err) {
      toast.dismiss(loadingToastId);
      addActivityLog('Verifikasi Key Premium', 'FAILED', 'Periksa koneksi internet');
      toast.error('Periksa koneksi internet');
      setViewState('error');
    } finally {
      setLoading(false);
    }
  };

  // Langkah 1: Kirim Email Login (Trigger)
  const handleSendEmailActivation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail.trim() || !userEmail.includes('@')) {
      toast.warning('Masukkan format email Alight Motion yang valid.');
      return;
    }

    setSendingActivation(true);
    const actToastId = toast.loading('Mengirim instruksi login Alight Motion...');

    try {
      const response = await fetch('/api/alight-motion/am-send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: userEmail.trim().toLowerCase(),
          device: deviceId,
          key: premiumKey
        }),
      });

      const resData = await response.json();
      toast.dismiss(actToastId);

      if (!response.ok) {
        let errorMsg = resData.error || 'Gagal mengirim email verifikasi';
        toast.error(errorMsg);
        addActivityLog('Kirim Email Login', 'FAILED', `${userEmail}: ${errorMsg}`);
        return;
      }

      setLastSentEmail(userEmail.trim().toLowerCase());
      setActivationStep(2); // Alihkan ke tahap input link verifikasi
      toast.success('Email Berhasil Dikirim! Silakan periksa kotak masuk/spam Anda.');
      addActivityLog('Kirim Email Login', 'SUCCESS', `Sesi email dikirim ke ${userEmail}`);
    } catch (err) {
      toast.dismiss(actToastId);
      toast.error('Gagal mengirim request. Periksa koneksi internet Anda.');
      addActivityLog('Kirim Email Login', 'FAILED', 'Gangguan koneksi internet');
    } finally {
      setSendingActivation(false);
    }
  };

  // Langkah 2: Selesaikan Verifikasi menggunakan link yang disalin
  const handleCompleteActivation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationLink.trim()) {
      toast.warning('Silakan tempel (paste) link login dari Gmail terlebih dahulu.');
      return;
    }

    setSendingActivation(true);
    const actToastId = toast.loading('Memproses tautan verifikasi Alight Motion...');

    try {
      const response = await fetch('/api/alight-motion/am-send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: lastSentEmail || userEmail.trim().toLowerCase(),
          link: verificationLink.trim(),
          url: verificationLink.trim(),
          device: deviceId,
          key: premiumKey
        }),
      });

      const resData = await response.json();
      toast.dismiss(actToastId);

      if (!response.ok) {
        let errorMsg = resData.error || 'Sesi tautan tidak valid atau kedaluwarsa';
        toast.error(errorMsg);
        addActivityLog('Verifikasi Link Alight Motion', 'FAILED', errorMsg);
        return;
      }

      toast.success(resData.message || 'Verifikasi Berhasil! Alight Motion Premium kini aktif!');
      addActivityLog('Aktivasi Alight Motion', 'SUCCESS', `Lisensi aktif untuk ${lastSentEmail || userEmail}`);
      // Alihkan ke Langkah 3 (Halaman Sukses)
      setVerificationLink('');
      setActivationStep(3);
    } catch (err) {
      toast.dismiss(actToastId);
      toast.error('Gagal memverifikasi link. Periksa koneksi internet.');
      addActivityLog('Verifikasi Link Alight Motion', 'FAILED', 'Gangguan koneksi internet');
    } finally {
      setSendingActivation(false);
    }
  };

  // Handler Logout
  const handleLogout = () => {
    // Hapus sesi autentikasi, tetapi pertahankan file history log dan Device ID agar tetap realistis
    localStorage.removeItem('syall_premium_session');
    setPremiumKey('');
    setVerificationData(null);
    setViewState('login');
    toast.info('Sesi diakhiri secara aman.');
  };

  // Fungsi pembantu mengekstrak sisa waktu masa aktif
  const getExpirationText = () => {
    if (verificationData && verificationData.expire) {
      return verificationData.expire; // Gunakan langsung jika ada dalam respons kyuu2nd.dev
    }
    if (verificationData && verificationData.expired_at) {
      return verificationData.expired_at;
    }
    return 'Layanan Aktif (Selamanya / Premium)'; // Fallback default yang membahagiakan
  };

  return (
    <div id="syall_app_wrapper" className="relative min-h-screen w-full flex flex-col items-center justify-between z-10 p-4 sm:p-6 md:p-8">
      {/* Background Partikel Canvas Ultra Indah */}
      <ParticlesBackground />

      {/* Ornamen Bola Glow Ambient Ungu-Biru di pojok atas & tengah */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-brand-purple/15 rounded-full blur-[120px] pointer-events-none animate-pulse-glow" />
      <div className="absolute top-3/4 left-1/3 w-[300px] h-[300px] bg-brand-blue/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Header Utama - Branding SYALL PREMIUM */}
      <header id="syall_header" className="w-full max-w-5xl flex flex-col items-center pt-2 pb-6 z-10 text-center select-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="flex flex-col items-center"
        >
          {/* Logo dengan Teks SYALL Berefek Gradien Ungu-Emas Glow */}
          <h1 className="text-4xl md:text-5xl font-heading font-extrabold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-brand-purple to-brand-gold drop-shadow-[0_0_20px_rgba(108,60,225,0.4)] text-glow-gold">
            SYALL
          </h1>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className="h-px w-6 bg-brand-gold/45" />
            <span className="text-xs font-mono tracking-[0.3em] text-brand-gold font-bold uppercase">
              PREMIUM ACTIVATOR
            </span>
            <span className="h-px w-6 bg-brand-gold/45" />
          </div>
        </motion.div>
      </header>

      {/* MAIN CONTAINER TAMPILAN INTERAKTIF */}
      <main className="w-full max-w-5xl flex-1 flex flex-col lg:flex-row gap-6 items-center justify-center z-10 py-6">
        
        {/* ANIMASI TRANSISI HIERARKI HALAMAN */}
        <div className="w-full lg:max-w-xl shrink-0 flex flex-col items-center justify-center h-full">
          <AnimatePresence mode="wait">
            
            {/* 1. HALAMAN LOGIN / VERIFIKASI */}
            {viewState === 'login' && (
              <motion.div
                key="login-view"
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 30 }}
                transition={{ duration: 0.35 }}
                className="w-full shadow-2xl rounded-3xl overflow-hidden glass-panel-heavy p-6 sm:p-8"
                id="view_login_card"
              >
                {/* Header Card */}
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-heading font-bold text-white mb-2">
                    Aktivasi Alight Motion
                  </h2>
                  <p className="text-neutral-400 text-sm">
                    Verifikasi Key Lisensi Premium Anda untuk melanjutkan.
                  </p>
                </div>

                <form onSubmit={handleVerify} className="space-y-5">
                  {/* Field: Device ID (Read Only, Auto Generated) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-brand-blue" />
                      DEVICE ID (AUTO-GENERATED)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={deviceId}
                        readOnly
                        className="w-full px-4 py-3 bg-neutral-900/80 border border-neutral-800 rounded-xl text-neutral-300 text-sm font-mono focus:outline-none focus:border-brand-blue/35 text-center cursor-default tracking-wide"
                        id="input_device_id"
                      />
                      <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse mr-2" />
                        <span className="text-[10px] font-mono font-bold text-emerald-400">READY</span>
                      </div>
                    </div>
                  </div>

                  {/* Field: Key Premium */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                        <Key className="w-4 h-4 text-brand-gold" />
                        KEY PREMIUM LISENSI
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setPremiumKey('Syallpremium2026');
                          toast.success('Key disalin ke form!');
                        }}
                        className="text-[10px] text-brand-gold hover:underline cursor-pointer bg-neutral-900 px-1.5 py-0.5 rounded border border-neutral-800"
                      >
                        Gunakan demo key
                      </button>
                    </div>
                    <div className="relative group">
                      <input
                        type="password"
                        placeholder="Masukkan Key Premium Anda"
                        value={premiumKey}
                        onChange={(e) => setPremiumKey(e.target.value)}
                        className="w-full px-4 py-3 bg-neutral-950/80 border border-neutral-800/80 rounded-xl text-white text-sm placeholder-neutral-500 focus:border-brand-purple/70 focus:ring-1 focus:ring-brand-purple/50 border-glow-focus text-center font-mono tracking-wider transition-all duration-300"
                        id="input_premium_key"
                      />
                    </div>
                  </div>

                  {/* Tombol Verifikasi dengan Loading */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue text-white font-semibold text-sm hover:from-brand-purple-dark hover:to-brand-blue/90 shadow-[0_4px_20px_rgba(108,60,225,0.3)] hover:shadow-[0_4px_25px_rgba(108,60,225,0.5)] transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer border border-brand-purple/35 hover:scale-[1.03] disabled:opacity-50 disabled:cursor-not-allowed"
                    id="btn_submit_verify"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Sedang Mengautentikasi...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4.5 h-4.5 text-brand-gold animate-bounce" />
                        Verifikasi Key Premium
                      </>
                    )}
                  </button>
                </form>

                {/* Banner Bantuan Informasi */}
                <div className="mt-6 p-4 rounded-xl bg-brand-purple/5 border border-brand-purple/10 flex gap-3 text-xs leading-relaxed text-neutral-400">
                  <HelpCircle className="w-6 h-6 text-brand-purple shrink-0" />
                  <div>
                    Sistem akan memverifikasi sidik jari perangkat (Device ID) secara otomatis ke server AM internal. Gunakan Key yang sah untuk membuka jalur aktivasi.
                  </div>
                </div>
              </motion.div>
            )}

            {/* 2. HALAMAN DASHBOARD (setelah sukses) */}
            {viewState === 'dashboard' && (
              <motion.div
                key="dashboard-view"
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 30 }}
                transition={{ duration: 0.35 }}
                className="w-full shadow-2xl rounded-3xl overflow-hidden glass-panel-heavy p-6 sm:p-8"
                id="view_dashboard_card"
              >
                {/* Header Welcome */}
                <div className="flex items-center justify-between border-b border-neutral-800/80 pb-4.5 mb-5.5">
                  <div className="space-y-1">
                    <div className="text-xs font-mono font-bold text-brand-purple tracking-wider">
                      ALIGHT MOTION PREMIUM
                    </div>
                    <h2 className="text-xl font-heading font-extrabold text-white truncate max-w-[240px]" title={deviceId}>
                      Hai, {deviceId}
                    </h2>
                  </div>
                  {/* Status BADGE Green Blinking */}
                  <div className="flex items-center gap-2 bg-emerald-950/40 border border-emerald-500/30 px-3 py-1.5 rounded-full select-none shadow-[0_0_15px_rgba(16,185,129,0.15)]">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-[11px] font-mono font-bold text-emerald-400 tracking-wider">
                      ACTIVE
                    </span>
                  </div>
                </div>

                {/* Info Card Lisensi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 flex flex-col justify-between">
                    <span className="text-[10px] font-mono text-neutral-500 tracking-wider">MEMBER SEJAK</span>
                    <span className="text-sm font-semibold text-white mt-1.5">Juni 2026</span>
                  </div>
                  <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 flex flex-col justify-between">
                    <span className="text-[10px] font-mono text-neutral-500 tracking-wider flex items-center gap-1">
                      <Clock className="w-3 h-3 text-brand-gold" /> MASA AKTIF EXPIRY
                    </span>
                    <span className="text-sm font-bold text-brand-gold mt-1.5 truncate" title={getExpirationText()}>
                      {getExpirationText()}
                    </span>
                  </div>
                </div>

                {/* Menu Fitur Utama: Wizard 3 Langkah */}
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-neutral-800/60 pb-2.5">
                    <h3 className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
                      <Zap className="w-4 h-4 text-brand-gold animate-pulse" />
                      Proses Aktivasi Alight Motion
                    </h3>
                    <div className="flex items-center gap-1">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${activationStep === 1 ? 'bg-brand-purple text-white' : 'bg-neutral-900 text-neutral-500'}`}>TATA 1</span>
                      <ChevronRight className="w-3 h-3 text-neutral-600" />
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${activationStep === 2 ? 'bg-brand-gold text-neutral-950 font-bold' : 'bg-neutral-900 text-neutral-500'}`}>TATA 2</span>
                      <ChevronRight className="w-3 h-3 text-neutral-600" />
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${activationStep === 3 ? 'bg-emerald-500 text-neutral-950 font-extrabold' : 'bg-neutral-900 text-neutral-500'}`}>SUKSES</span>
                    </div>
                  </div>

                  <AnimatePresence mode="wait">
                    {activationStep === 1 && (
                      <motion.form
                        key="activation-step-1"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-4"
                        onSubmit={handleSendEmailActivation}
                      >
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-neutral-400 block text-left">
                            MASUKKAN EMAIL ALIGHT MOTION (GMAIL)
                          </label>
                          <input
                            type="email"
                            required
                            placeholder="Contoh: user@gmail.com"
                            value={userEmail}
                            onChange={(e) => setUserEmail(e.target.value)}
                            className="w-full px-4 py-2.5 bg-neutral-950/80 border border-neutral-800/80 rounded-xl text-white text-sm placeholder-neutral-600 focus:border-brand-purple/70 focus:ring-1 focus:ring-brand-purple/50 border-glow-focus text-center transition-all duration-300"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={sendingActivation}
                          className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue text-white font-semibold text-xs hover:scale-[1.025] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 shadow-[0_4px_15px_rgba(108,60,225,0.25)]"
                        >
                          {sendingActivation ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              Mengirim Email Request...
                            </>
                          ) : (
                            <>
                              <Send className="w-4 h-4 text-white" />
                              Langkah 1: Kirim Email Login
                            </>
                          )}
                        </button>
                      </motion.form>
                    )}

                    {activationStep === 2 && (
                      <motion.form
                        key="activation-step-2"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-4"
                        onSubmit={handleCompleteActivation}
                      >
                        {/* Instruksi Persis Sesuai Spek */}
                        <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2 text-start">
                          <div className="text-xs font-bold text-brand-gold flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 animate-bounce" />
                            Verifikasi Berhasil Dikirim ke {lastSentEmail}!
                          </div>
                          <p className="text-[11px] text-neutral-400 font-sans leading-relaxed">
                            Silakan ikuti instruksi berikut untuk melanjutkan proses login Alight Motion:
                          </p>
                          <ol className="text-[11px] text-neutral-400 font-sans list-decimal list-inside space-y-1.5 pl-1">
                            <li><strong>Buka Aplikasi Gmail</strong> di ponsel Anda.</li>
                            <li><strong>Cek Folder Spam</strong> (atau kotak masuk utama jika tidak ada).</li>
                            <li>Cari Email dari: <code className="text-brand-purple">noreply@alight-creative.firebaseapp.com</code>.</li>
                            <li><strong>Buka Email Tersebut</strong>, lalu ketuk dan <strong>TAHAN LAMA</strong> pada tombol atau teks <em>Login ke Alight Creative</em>.</li>
                            <li>Pilih <strong>Salin URL</strong> atau <strong>Copy Link Address</strong>.</li>
                          </ol>
                        </div>

                        {/* Input Link Verifikasi yang disalin */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-neutral-400 block text-left">
                            TEMPEL / PASTE URL EMAIL LOGIN YANG DISALIN
                          </label>
                          <textarea
                            rows={3}
                            required
                            placeholder="Tempel link https://alightcreative.page.link/... di sini"
                            value={verificationLink}
                            onChange={(e) => setVerificationLink(e.target.value)}
                            className="w-full px-4 py-2.5 bg-neutral-950/80 border border-neutral-800/80 rounded-xl text-white text-xs placeholder-neutral-600 focus:border-brand-gold/70 focus:ring-1 focus:ring-brand-gold/50 border-glow-focus font-mono leading-relaxed transition-all duration-300"
                          />
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setActivationStep(1)}
                            className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 text-xs font-semibold rounded-xl transition-all"
                          >
                            Kembali
                          </button>
                          <button
                            type="submit"
                            disabled={sendingActivation}
                            className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-brand-gold to-brand-purple text-neutral-950 font-bold text-xs hover:scale-[1.025] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 shadow-[0_4px_15px_rgba(251,191,36,0.25)]"
                          >
                            {sendingActivation ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin text-neutral-950" />
                                Memproses Link Verifikasi...
                              </>
                            ) : (
                              <>
                                <Zap className="w-4 h-4 text-neutral-950" />
                                Langkah 2: Selesaikan Sesi Aktivasi
                              </>
                            )}
                          </button>
                        </div>
                      </motion.form>
                    )}

                    {activationStep === 3 && (
                      <motion.div
                        key="activation-step-3"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="space-y-4"
                      >
                        {/* Halaman Sukses Aktivasi Terverifikasi */}
                        <div className="p-5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 text-start space-y-4 shadow-[0_4px_20px_rgba(16,185,129,0.1)] relative overflow-hidden">
                          {/* Partikel Hiasan Sparkle */}
                          <div className="absolute top-2 right-2 text-emerald-400/40 animate-pulse">
                            <Sparkles className="w-5 h-5" />
                          </div>

                          <div className="flex items-center gap-2.5 border-b border-emerald-500/20 pb-3">
                            <div className="p-1.5 bg-emerald-500/20 rounded-full text-emerald-400">
                              <CheckCircle2 className="w-6 h-6 shrink-0 font-bold text-emerald-400" />
                            </div>
                            <div>
                              <h4 className="text-sm font-extrabold text-emerald-400 tracking-wide font-heading">
                                🎉 Verifikasi Berhasil!
                              </h4>
                              <p className="text-[10px] text-neutral-400 font-mono">
                                ALIGHT MOTION ACCOUNT ACTIVATED
                              </p>
                            </div>
                          </div>

                          <p className="text-xs text-neutral-300 font-sans leading-relaxed">
                            Proses verifikasi untuk email <strong className="text-emerald-300 underline underline-offset-2 break-all">{lastSentEmail || userEmail}</strong> telah berhasil diselesaikan.
                          </p>

                          <div className="space-y-2 pt-1">
                            <span className="text-[10.5px] font-bold text-brand-gold tracking-widest block font-mono">
                              *LANGKAH SELANJUTNYA:*
                            </span>
                            <ul className="text-xs text-neutral-300 font-sans space-y-2 pl-0.5">
                              <li className="flex items-start gap-2">
                                <span className="w-5 h-5 rounded bg-neutral-900 border border-neutral-800 text-[10.5px] font-mono text-emerald-400 font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
                                <span>Silakan buka aplikasi <strong>Alight Motion</strong> Anda.</span>
                              </li>
                              <li className="flex items-start gap-2">
                                <span className="w-5 h-5 rounded bg-neutral-900 border border-neutral-800 text-[10.5px] font-mono text-emerald-400 font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
                                <span>Pilih opsi <strong>Masuk</strong> atau <strong>Login</strong> menggunakan Email atau Akun Google.</span>
                              </li>
                              <li className="flex items-start gap-2">
                                <span className="w-5 h-5 rounded bg-neutral-900 border border-neutral-800 text-[10.5px] font-mono text-emerald-400 font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
                                <span>Masukkan email yang baru saja Anda verifikasi (<code className="text-emerald-300 font-mono break-all">{lastSentEmail || userEmail}</code>).</span>
                              </li>
                              <li className="flex items-start gap-2">
                                <span className="w-5 h-5 rounded bg-neutral-900 border border-neutral-800 text-[10.5px] font-mono text-emerald-400 font-bold flex items-center justify-center shrink-0 mt-0.5">4</span>
                                <span className="text-neutral-300 font-sans">Akun Anda sekarang telah aktif <strong>Premium</strong> dengan durasi keanggotaan <strong className="text-emerald-400">1 Tahun</strong>.</span>
                              </li>
                            </ul>
                          </div>

                          <div className="pt-2 text-center border-t border-emerald-500/10 text-[11px] font-semibold text-emerald-400 tracking-wider">
                            Selamat berkarya! 🚀✨
                          </div>
                        </div>

                        {/* Tombol aksi */}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(`🎉 Verifikasi Berhasil!\n\nProses verifikasi untuk email ${lastSentEmail || userEmail} telah berhasil diselesaikan.\n\n*Langkah Selanjutnya:*\n1. Silakan buka aplikasi Alight Motion Anda.\n2. Pilih opsi Masuk atau Login menggunakan Email atau Akun Google.\n3. Masukkan email yang baru saja Anda verifikasi (${lastSentEmail || userEmail}).\n4. Akun Anda sekarang telah aktif Premium dengan durasi keanggotaan 1 Tahun.\n\nSelamat berkarya!`);
                              toast.success('Panduan berhasil disalin!');
                            }}
                            className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-white px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-neutral-400" />
                            Salin Detail
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setUserEmail('');
                              setActivationStep(1);
                            }}
                            className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-neutral-950 hover:opacity-90 font-bold py-2.5 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-neutral-950" />
                            Aktivasi Email Baru
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Tombol Logout (Hapus storage & reset state) */}
                  <div className="pt-2 border-t border-neutral-800/40">
                    <button
                      onClick={handleLogout}
                      className="w-full py-2.5 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-850 border border-neutral-800/80 text-neutral-400 hover:text-white font-medium text-xs tracking-wider transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
                      id="btn_logout_dashboard"
                    >
                      <LogOut className="w-3.5 h-3.5 text-neutral-500" />
                      LOGOUT SESI AKTIF
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 3. HALAMAN ERROR / EXPIRED */}
            {viewState === 'error' && (
              <motion.div
                key="error-view"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className="w-full shadow-2xl rounded-3xl overflow-hidden glass-panel-heavy border-red-500/20 p-6 sm:p-8 text-center"
                id="view_error_card"
              >
                {/* Icon Alert */}
                <div className="mx-auto w-16 h-16 bg-red-950/45 border-1.5 border-red-500/40 rounded-full flex items-center justify-center mb-5 animate-bounce">
                  <ShieldAlert className="w-8 h-8 text-red-400" />
                </div>

                <h2 className="text-2xl font-heading font-bold text-white mb-2">
                  Aktivasi Gagal
                </h2>
                
                <p className="text-neutral-400 text-sm mb-6 max-w-sm mx-auto leading-relaxed">
                  Kode lisensi (Key) tidak valid, sudah kadaluarsa, atau akses ditolak oleh firewall internal API kyuu2nd.dev.
                </p>

                {/* Boarding info untuk visual key */}
                {premiumKey && (
                  <div className="py-2.5 px-4 rounded-lg bg-neutral-900/80 border border-neutral-800 font-mono text-xs text-neutral-400 select-all mb-6 break-all">
                    Key dicoba: <span className="text-red-400">{premiumKey}</span>
                  </div>
                )}

                {/* Tombol kembali */}
                <button
                  onClick={() => {
                    setViewState('login');
                    toast.info('Silakan isi form dengan Key Lisensi yang baru.');
                  }}
                  className="w-full py-3 px-5 rounded-xl bg-neutral-900 border border-neutral-800 text-white font-semibold text-sm hover:bg-neutral-800 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 hover:scale-[1.01]"
                  id="btn_retry_login"
                >
                  <RefreshCw className="w-4 h-4 text-brand-purple" />
                  Coba Lisensi Lain
                </button>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* RIWAYAT AKTIVITAS (SIMPAN DI LOCALSTORAGE) */}
        {/* Tampilan Desktop & Desktop Rail */}
        <div className="w-full lg:flex-1 flex flex-col justify-start">
          
          {/* Judul Panel History */}
          <div className="flex items-center justify-between mb-4.5">
            <h3 className="font-heading font-medium text-white flex items-center gap-2 text-sm select-none">
              <History className="w-4 h-4 text-brand-purple" />
              Riwayat Aktivitas Perangkat
            </h3>
            <span className="text-[10px] font-mono bg-neutral-900 text-neutral-400 border border-neutral-800 px-2 py-0.5 rounded">
              {activityLogs.length} LOGS
            </span>
          </div>

          <div className="rounded-2xl glass-panel p-4 overflow-hidden h-[360px] flex flex-col">
            {activityLogs.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-neutral-500 opacity-60">
                <History className="w-12 h-12 mb-2 animate-slow-spin text-neutral-600" />
                <p className="text-xs">Belum ada aktivitas tercatat pada perangkat ini.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto pr-1 space-y-3 custom-scrollbar">
                {activityLogs.map((log) => (
                  <div 
                    key={log.id} 
                    className="p-3 bg-neutral-900/65 rounded-xl border border-neutral-800/60 flex flex-col md:flex-row justify-between md:items-center gap-3 hover:bg-neutral-900 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full ${log.status === 'SUCCESS' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span className="text-xs font-bold text-neutral-200">
                          {log.action}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-neutral-500 flex flex-col gap-0.5 sm:flex-row sm:gap-2">
                        <span>{log.timestamp}</span>
                        <span className="hidden sm:inline">|</span>
                        <span className="truncate max-w-[120px]" title={log.key}>Key: {log.key === '-' ? '-' : '••••' + log.key.slice(-4)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-2.5">
                      {log.details && (
                        <span className="text-[10px] text-neutral-400 italic font-sans max-w-[140px] truncate" title={log.details}>
                          {log.details}
                        </span>
                      )}
                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        log.status === 'SUCCESS' 
                          ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-500/25' 
                          : 'bg-red-950/70 text-red-400 border border-red-500/25'
                      }`}>
                        {log.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </main>

      {/* FOOTER - LISENSI MERK */}
      <footer id="syall_footer" className="w-full max-w-5xl text-center py-4 border-t border-neutral-900/80 mt-6 z-10 select-none">
        <p className="text-[11px] font-mono text-neutral-500 tracking-wide">
          &copy; 2026 Syall Premium - All Rights Reserved
        </p>
        <p className="text-[9px] font-mono text-neutral-600 mt-1">
          Bypass server proxy didukung oleh Alight Motion Internal API v2
        </p>
      </footer>
    </div>
  );
}
