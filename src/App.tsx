import { useState, useEffect, FormEvent } from "react";
import {
  Globe,
  Link as LinkIcon,
  Shield,
  BookOpen,
  FileCheck,
  AlertCircle,
  Plus,
  Trash2,
  Copy,
  Check,
  Lock,
  Unlock,
  RefreshCw,
  FileText,
  Calendar,
  LogOut,
  Search,
  CheckCircle,
  ChevronRight,
  HelpCircle,
  Settings,
  Activity,
  ArrowUpRight
} from "lucide-react";

interface Link {
  id: string;
  category: string;
  title: string;
  url: string;
  description: string;
  isActive: boolean;
  updatedAt: string;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
}

interface PortalData {
  links: Link[];
  announcements: Announcement[];
}

export default function App() {
  // Portal links & announcements loaded from Express server
  const [links, setLinks] = useState<Link[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Search/Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Admin Access State
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcodeError, setPasscodeError] = useState("");

  // Admin Editor Form States
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDesc, setEditDesc] = useState("");

  // New Link States
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newCategory, setNewCategory] = useState("backup_ip");
  const [newDesc, setNewDesc] = useState("");

  // New Announcement States
  const [newAnnTitle, setNewAnnTitle] = useState("");
  const [newAnnContent, setNewAnnContent] = useState("");

  // Copy Feedback State
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  // Load backend data on load
  const fetchPortalData = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/portal-data");
      if (!res.ok) throw new Error("Gagal memuat konfigurasi server.");
      const data: PortalData = await res.json();
      setLinks(data.links);
      setAnnouncements(data.announcements);
    } catch (err: any) {
      setErrorMsg("Koneksi gagal ke server utama. Periksa apakah server backend aktif.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPortalData();
    // Restores admin session securely if previously authenticated
    const savedCode = localStorage.getItem("erapor_admin_code");
    if (savedCode === "admin123") {
      setIsUnlocked(true);
    }
  }, []);

  // Quick Action: Copy URL to clipboard
  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLinkId(id);
    setSuccessMsg("Link e-Rapor disalin ke clipboard!");
    setTimeout(() => {
      setCopiedLinkId(null);
      setSuccessMsg("");
    }, 2500);
  };

  // Quick Action: Verify Operator credentials
  const handleVerifyPasscode = async (e: FormEvent) => {
    e.preventDefault();
    setPasscodeError("");
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcodeInput })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsUnlocked(true);
        localStorage.setItem("erapor_admin_code", "admin123");
        setPasscodeInput("");
        setSuccessMsg("Akses Operator Terbuka! Sekarang Anda bisa edit link.");
        setTimeout(() => setSuccessMsg(""), 3000);
      } else {
        setPasscodeError(data.error || "Passcode salah!");
      }
    } catch {
      setPasscodeError("Server gagal merespon validasi.");
    }
  };

  // Quick Action: Log Out
  const handleLogout = () => {
    setIsUnlocked(false);
    localStorage.removeItem("erapor_admin_code");
    setEditingLinkId(null);
    setSuccessMsg("Mode Operator dinonaktifkan.");
    setTimeout(() => setSuccessMsg(""), 2000);
  };

  // Admin action: Save a newly created link
  const handleAddLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) {
      alert("Judul dan URL wajib diisi!");
      return;
    }
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": "admin123"
        },
        body: JSON.stringify({
          category: newCategory,
          title: newTitle,
          url: newUrl,
          description: newDesc
        })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      setSuccessMsg("Link Baru berhasil ditambahkan ke landing page!");
      setNewTitle("");
      setNewUrl("");
      setNewDesc("");
      setShowAddForm(false);
      fetchPortalData();
      setTimeout(() => setSuccessMsg(""), 3500);
    } catch (err: any) {
      alert(err.message || "Gagal menambah link.");
    }
  };

  // Admin action: Select a link to edit in-place
  const startEditLink = (link: Link) => {
    setEditingLinkId(link.id);
    setEditTitle(link.title);
    setEditUrl(link.url);
    setEditCategory(link.category);
    setEditDesc(link.description);
  };

  // Admin action: Save modifications to an existing link
  const handleSaveEditLink = async (id: string) => {
    if (!editTitle.trim() || !editUrl.trim()) {
      alert("Judul dan URL tidak boleh kosong!");
      return;
    }
    try {
      const res = await fetch(`/api/links/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": "admin123"
        },
        body: JSON.stringify({
          title: editTitle,
          url: editUrl,
          category: editCategory,
          description: editDesc
        })
      });
      if (!res.ok) throw new Error("Gagal menyimpan perubahan link.");
      setSuccessMsg("Link berhasil diperbarui di server!");
      setEditingLinkId(null);
      fetchPortalData();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Admin action: Deactivate or Activate a link
  const handleToggleActive = async (link: Link) => {
    try {
      const res = await fetch(`/api/links/${link.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": "admin123"
        },
        body: JSON.stringify({ isActive: !link.isActive })
      });
      if (!res.ok) throw new Error("Gagal merubah status link.");
      fetchPortalData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Admin action: Delete a link permanently
  const handleDeleteLink = async (id: string) => {
    if (!confirm("Hapus link ini secara permanen dari landing page?")) return;
    try {
      const res = await fetch(`/api/links/${id}`, {
        method: "DELETE",
        headers: { "x-admin-passcode": "admin123" }
      });
      if (!res.ok) throw new Error("Gagal menghapus.");
      setSuccessMsg("Tautan berhasil dihapus.");
      fetchPortalData();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Admin action: Create Announcement bulletin
  const handleAddAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAnnTitle.trim() || !newAnnContent.trim()) {
      alert("Mohon isi judul dan isi pengumuman.");
      return;
    }
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": "admin123"
        },
        body: JSON.stringify({ title: newAnnTitle, content: newAnnContent })
      });
      if (!res.ok) throw new Error("Gagal mengirim pengumuman.");
      setSuccessMsg("Pengumuman berhasil diposting!");
      setNewAnnTitle("");
      setNewAnnContent("");
      fetchPortalData();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Admin action: Remove announcement
  const handleDeleteAnnouncement = async (id: string) => {
    try {
      const res = await fetch(`/api/announcements/${id}`, {
        method: "DELETE",
        headers: { "x-admin-passcode": "admin123" }
      });
      if (!res.ok) throw new Error("Gagal menghapus");
      setSuccessMsg("Pengumuman telah ditarik.");
      fetchPortalData();
      setTimeout(() => setSuccessMsg(""), 2000);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Clean Categories for teacher sidebar
  const categories = [
    { value: "all", label: "Semua Link Akses" },
    { value: "kurikulum_merdeka", label: "Kurikulum Merdeka 🛡️" },
    { value: "backup_ip", label: "Link Cloud / Ngrok ⚡" },
    { value: "panduan", label: "Buku Panduan Rapor 📖" }
  ];

  // Primary active Link (typically Ngrok/Main Portal link) displayed in the Hero Card
  const primaryActiveLink = links.find(l => l.isActive && l.category === "backup_ip") || 
                            links.find(l => l.isActive && l.category === "kurikulum_merdeka") || 
                            links.find(l => l.isActive);

  // Filter links based on category & search text
  const filteredLinks = links.filter(l => {
    const isMatchedCat = selectedCategory === "all" || l.category === selectedCategory;
    const isMatchedSearch = searchQuery === "" || 
      l.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Normal teachers only see active links, operator sees everything (to toggle / edit)
    const isVisible = isUnlocked ? true : l.isActive;

    return isMatchedCat && isMatchedSearch && isVisible;
  });

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col antialiased font-sans p-4 sm:p-6 lg:p-8 gap-6 max-w-[1440px] mx-auto">
      
      {/* Top Professional Header Bento Box */}
      <header className="bg-white border border-slate-200 p-6 rounded-[2rem] shadow-xs flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="bg-indigo-600 p-3 rounded-2xl text-white shadow-md">
            <Globe className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">Portal e-Rapor Terpusat</h1>
            <p className="text-slate-500 text-xs font-semibold">SMPN 1 Manonjaya — Akses Mandiri Layanan Cloud & Lokal</p>
          </div>
        </div>

        {/* Dynamic Status Badges and Active Role Indicator */}
        <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-slate-150">
          <button
            onClick={() => {
              fetchPortalData();
              setSuccessMsg("Koneksi berhasil disegarkan!");
              setTimeout(() => setSuccessMsg(""), 2000);
            }}
            title="Refresh links data"
            className="p-3 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-indigo-600 transition-all rounded-xl cursor-pointer"
          >
            <RefreshCw className="h-4.5 w-4.5" />
          </button>

          <div className="text-right hidden sm:block">
            <p className="text-xs font-extrabold text-slate-700">Tahun Pelajaran</p>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 border border-indigo-200 text-indigo-800">
              <Activity className="w-3 h-3 text-indigo-600" />
              Tahun Ajaran 2026/2027
            </span>
          </div>

          <div className="h-8 w-px bg-slate-200 hidden sm:block"></div>

          <div className="text-right">
            <p className="text-xs font-extrabold text-slate-705">Status Tunnel</p>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
              primaryActiveLink ? "bg-emerald-100 border border-emerald-300 text-emerald-800" : "bg-rose-100 border border-rose-300 text-rose-800"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${primaryActiveLink ? "bg-emerald-500 animate-ping" : "bg-rose-500"}`}></span>
              {primaryActiveLink ? "Server Tunnel: Online" : "Server Tunnel: Offline"}
            </span>
          </div>

          <div className="h-8 w-px bg-slate-200 hidden sm:block"></div>

          {isUnlocked && (
            <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-150 rounded-2xl px-3.5 py-1.5">
              <span className="text-[11px] font-black tracking-wide text-indigo-805 uppercase">🔑 Operator Aktif</span>
              <button 
                onClick={handleLogout} 
                className="text-slate-500 hover:text-rose-600 transition-colors p-0.5 cursor-pointer"
                title="Keluar dari Panel Admin"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Dynamic Pop alerts / Toast Notifications */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 shadow-xs animate-pulse">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="text-xs text-rose-800 font-bold">{errorMsg}</div>
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 shadow-xs animate-fade-in">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 animate-bounce" />
          <div className="text-xs text-emerald-800 font-extrabold">{successMsg}</div>
        </div>
      )}

      {/* GRID CONTAINER FOR BENTO CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">

        {/* 1. MAIN HERO BANNER BENTO (col-span-2, row-span-2 on standard resolution) */}
        <div className="col-span-1 md:col-span-2 bg-indigo-600 rounded-[2.5rem] p-8 sm:p-10 text-white relative overflow-hidden flex flex-col justify-between border border-indigo-500 shadow-xl min-h-[360px]">
          
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest border border-white/20 text-indigo-100 mb-6 font-mono">
              🚀 Link Utama Aktif Semester Ini
            </div>

            {primaryActiveLink ? (
              <div className="flex flex-col gap-3">
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight font-display mb-1">
                  Akses Server Utama <br />e-Rapor SMPN 1
                </h2>
                <div className="max-w-md bg-white/10 rounded-2xl p-4 border border-white/10 text-xs text-indigo-100 leading-relaxed">
                  <p className="font-bold mb-1">📢 Alamat Akses Guru Saat ini:</p>
                  <code className="text-[13px] bg-slate-900/40 text-rose-200 px-2 py-1 rounded font-mono font-bold block select-all break-all border border-slate-950/20">
                    {primaryActiveLink.url}
                  </code>
                  <p className="mt-2 text-[10px] opacity-75 font-sans">
                    *Tautan di atas adalah link Ngrok/Cloud server terowongan (tunneling) yang dikonfigurasi operator untuk pengisian rapor dari rumah masing-masing siswa/guru.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <h2 className="text-2xl font-black text-rose-200">Server Rapor Belum Dipetakan</h2>
                <p className="text-xs text-indigo-100 max-w-sm mt-1">
                  Belum ada link Ngrok aktif yang didaftarkan. Harap login sebagai Operator Sekolah menggunakan tombol konfigurasi untuk menyematkan link e-Rapor Anda.
                </p>
              </div>
            )}
          </div>

          <div className="relative z-10 flex flex-wrap gap-3 mt-8">
            {primaryActiveLink && (
              <>
                <a
                  href={primaryActiveLink.url}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white text-indigo-700 hover:bg-slate-50 hover:shadow-indigo-700/50 active:scale-95 transition-all text-xs font-black px-6 py-3.5 rounded-2xl shadow-md inline-flex items-center gap-2 cursor-pointer"
                >
                  Buka Server e-Rapor
                  <ArrowUpRight className="w-4 h-4 text-indigo-600" />
                </a>

                <button
                  onClick={() => handleCopyLink(primaryActiveLink.url, "primary")}
                  className="bg-indigo-700/60 text-white font-bold hover:bg-indigo-805 px-5 py-3 rounded-2xl text-xs flex items-center gap-1.5 transition-all border border-white/10 cursor-pointer active:scale-95"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Salin Link
                </button>
              </>
            )}
          </div>

          {/* Decorative artistic absolute background circles */}
          <div className="absolute -right-24 -bottom-24 w-80 h-80 bg-indigo-500 rounded-full opacity-35 pointer-events-none"></div>
          <div className="absolute -right-12 -top-12 w-44 h-44 bg-indigo-400 rounded-full opacity-20 pointer-events-none"></div>
        </div>

        {/* 2. STATS / DEADLINE Rapor (col-span-1) */}
        <div className="col-span-1 bg-slate-900 rounded-[2.5rem] p-6 text-white flex flex-col justify-between border border-slate-800 shadow-lg min-h-[170px] relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-24 h-24 bg-slate-800 rounded-full opacity-30 pointer-events-none"></div>
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-black tracking-widest block font-mono">📅 Batas Waktu</span>
            <div className="text-3xl font-black mb-1 text-yellow-400 tracking-tight font-display mt-2">15 JUNI 2026</div>
            <p className="text-[11px] text-slate-450 text-slate-400 leading-relaxed">
              Penutupan pengisian & sinkronisasi nilai nasional oleh Kemdikbudristek.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-yellow-405 bg-yellow-400 animate-ping"></span>
            <span className="text-[10px] text-yellow-300 font-extrabold uppercase">Harap Selesaikan Sebelum Deadline</span>
          </div>
        </div>

        {/* 3. SUPPORT PORTAL (col-span-1) */}
        <div className="col-span-1 bg-white rounded-[2.5rem] p-6 border border-slate-200 shadow-xs flex flex-col justify-between min-h-[170px] hover:shadow-md transition-all">
          <div>
            <div className="bg-rose-100 text-rose-600 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-3">
              <HelpCircle className="h-6 w-6" />
            </div>
            <h4 className="font-extrabold text-slate-800 text-sm tracking-tight font-display">Hubungi IT Support</h4>
            <p className="text-slate-500 text-[11px] leading-snug mt-1.5">
              Mengalami kendala login server? Hubungi Operator SMPN 1 Manonjaya di Ruang Lab Komputer Utama atau kirim pesan WhatsApp.
            </p>
          </div>
          <a
            href="https://wa.me/6281234567890?text=Halo%20Admin%20saya%20guru%20mengalami%20kendala%20login%20erapor"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-indigo-600 font-extrabold hover:text-indigo-805 flex items-center gap-1.5 transition-all mt-4 self-start"
          >
            Hubungi Operator WA &rarr;
          </a>
        </div>

        {/* 4. PROGRESS BAR (col-span-1) */}
        <div className="col-span-1 bg-white rounded-[2.5rem] p-6 border border-slate-200 shadow-xs flex flex-col justify-between min-h-[170px] hover:shadow-md transition-all">
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-black tracking-widest block font-mono">📊 Progress Unggah</span>
            <div className="flex justify-between items-center mt-2.5 mb-1.5">
              <h4 className="font-extrabold text-slate-800 text-xs">Nilai Terunggah</h4>
              <span className="text-indigo-600 font-extrabold font-mono text-xs bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-md">
                74%
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 h-full w-[74%] rounded-full"></div>
            </div>
          </div>
          <div className="text-[10px] text-slate-500 font-bold leading-normal mt-2">
            <span>89 Guru</span> dari total <span>120 Guru</span> telah menyelesaikan input.
          </div>
        </div>

        {/* 5. DOWNLOAD DOKUMEN PANDUAN QUICK TILE (col-span-1) */}
        <div className="col-span-1 bg-gradient-to-b from-slate-50 to-slate-100 rounded-[2.5rem] p-6 border border-dashed border-slate-300 flex flex-col justify-between min-h-[170px] text-center items-center hover:bg-slate-100 transition-all">
          <div className="flex flex-col items-center">
            <div className="p-3 bg-white border border-slate-200 rounded-xl text-slate-600 mb-2">
              <FileText className="h-5 w-5 text-indigo-600 animate-bounce" />
            </div>
            <p className="text-slate-800 font-black text-xs font-display">Manual Buku Saku</p>
            <p className="text-slate-500 text-[10px] leading-relaxed mt-1">
              Panduan Resmi Penilaian Deskripsi Kemdikbudristek (Format PDF - 2.4 MB)
            </p>
          </div>
          <a
            href="https://ditpsmp.kemdikbud.go.id/panduan-pembelajaran-dan-asesmen-kurikulum-merdeka/"
            target="_blank"
            rel="noreferrer"
            className="text-[11px] text-slate-700 bg-white border border-slate-300 px-4 py-2 rounded-xl font-bold hover:bg-slate-200 transition-all w-full cursor-pointer"
          >
            Saring & Unduh PDF
          </a>
        </div>

      </div>

      {/* LOWER CONTENT SECTION (Split: Left = Link Directory & Admin Control, Right = AI Companion & Bulletin Board) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start my-4">

        {/* LEFT COLUMN: TAUTAN DIREKTORI & ADMIN CONTROL PANEL (col-span-7) */}
        <div className="lg:col-span-7 flex flex-col gap-6 w-full">
          
          {/* Bento Box: Link Directory Header & Filters */}
          <div className="bg-white border border-slate-200 rounded-[2rem] p-6 sm:p-8 shadow-xs flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="font-display font-black text-lg text-slate-900 tracking-tight">
                  Direktori & Tautan Alternatif e-Rapor
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Pilih atau cari alamat IP lokal atau Ngrok yang ingin Anda akses semester ini.
                </p>
              </div>

              {isUnlocked && (
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="inline-flex items-center gap-1.5 px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-xs shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Link Baru
                </button>
              )}
            </div>

            {/* Admin Add Link Form Overlay-style element inside the bento */}
            {isUnlocked && showAddForm && (
              <form onSubmit={handleAddLink} className="p-5 bg-indigo-50/50 border border-indigo-150 rounded-2xl flex flex-col gap-4 animate-fade-in">
                <h4 className="text-xs font-black text-indigo-900 uppercase">Tambah Tautan Akses e-Rapor Baru</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-650 uppercase mb-1">Kategori Tautan</label>
                    <select
                      className="w-full bg-white border border-slate-250 rounded-xl p-2.5 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                    >
                      <option value="kurikulum_merdeka">Kurikulum Merdeka 🛡️</option>
                      <option value="backup_ip">Cloud IP / Ngrok Server ⚡</option>
                      <option value="panduan">Buku Panduan 📖</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-650 uppercase mb-1">Judul Tautan / Sekolah</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-slate-250 rounded-xl p-2.5 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      placeholder="Contoh: Server Kelas X (IKM Ngrok)"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-650 uppercase mb-1">Alamat URL Rapor (Ngrok / IP Lokal)</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-slate-250 rounded-xl p-2.5 text-xs font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      placeholder="https://bcde-12-34-56-78.ngrok-free.app atau http://192.168.1.102:8101"
                      value={newUrl}
                      onChange={(e) => setNewUrl(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-650 uppercase mb-1">Deskripsi Tambahan</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-slate-250 rounded-xl p-2.5 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      placeholder="Informasi pelengkap misal: Gunakan koneksi wifi sekolah atau internet rumah."
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                  >
                    Simpan Link
                  </button>
                </div>
              </form>
            )}

            {/* Category selection pill buttons & search bar */}
            <div className="flex flex-col gap-4">
              <div className="relative">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari link e-rapor, kategori, atau deskripsi..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-3 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none placeholder-slate-400"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-2">
                {categories.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setSelectedCategory(cat.value)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      selectedCategory === cat.value
                        ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                        : "bg-white border-slate-100 text-slate-650 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rendering Link directories inside elegant list blocks */}
            <div className="flex flex-col gap-4">
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-3 text-xs font-medium">
                  <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
                  Mengunduh database alamat rapor terbaru...
                </div>
              ) : filteredLinks.length === 0 ? (
                <div className="py-12 text-center text-slate-500 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                  <Globe className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-pulse" />
                  <p className="text-xs font-bold text-slate-600">Tidak ada tautan terdaftar pada kategori ini.</p>
                  <p className="text-[11px] text-slate-400 mt-1">Coba sesuaikan kata kunci Anda atau lapor ke operator.</p>
                </div>
              ) : (
                filteredLinks.map((link) => {
                  const isEditing = editingLinkId === link.id;
                  return (
                    <div
                      key={link.id}
                      className={`border transition-all rounded-3xl p-5 relative flex flex-col gap-4 ${
                        isEditing 
                          ? "bg-indigo-50/20 border-indigo-400 shadow-md" 
                          : !link.isActive
                          ? "bg-slate-50 border-slate-200 border-dashed opacity-60"
                          : "bg-white border-slate-200 shadow-xs hover:border-indigo-200 hover:-translate-y-0.5"
                      }`}
                    >
                      {/* Interactive Edit Input panel */}
                      {isEditing ? (
                        <div className="flex flex-col gap-3">
                          <div className="flex justify-between items-center pb-2 border-b border-indigo-100">
                            <span className="text-[10px] font-black text-indigo-800 uppercase">📝 Mode Edit Tautan</span>
                            <span className="text-[9px] text-slate-400 font-mono">ID: {link.id}</span>
                          </div>
                          <div>
                            <label className="block text-[9px] font-black text-slate-500 uppercase mb-1">Judul Server Link</label>
                            <input
                              type="text"
                              value={editTitle}
                              className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-bold"
                              onChange={(e) => setEditTitle(e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-black text-slate-500 uppercase mb-1">Alamat Ngrok / IP</label>
                            <input
                              type="text"
                              value={editUrl}
                              className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-mono text-indigo-700"
                              onChange={(e) => setEditUrl(e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-black text-slate-500 uppercase mb-1">Penjelasan Tautan</label>
                            <input
                              type="text"
                              value={editDesc}
                              className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-650"
                              onChange={(e) => setEditDesc(e.target.value)}
                            />
                          </div>
                          <div className="flex justify-end gap-2 mt-2">
                            <button
                              onClick={() => setEditingLinkId(null)}
                              className="px-3.5 py-1.5 text-xs font-bold bg-white border border-slate-200 hover:bg-slate-55 rounded-lg cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              onClick={() => handleSaveEditLink(link.id)}
                              className="px-4 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer shadow-xs"
                            >
                              Simpan Perubahan
                            </button>
                          </div>
                        </div>
                      ) : (
                        // Standard display panel
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                          <div className="flex flex-col gap-1.5 max-w-lg">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[9px] uppercase tracking-wide px-2 py-0.5 rounded font-black font-mono border border-slate-200 bg-slate-50 text-slate-600">
                                {link.category.replace("_", " ")}
                              </span>
                              {!link.isActive && (
                                <span className="text-[9px] uppercase font-black tracking-wide px-2 py-0.5 rounded bg-rose-100 border border-rose-200 text-rose-800">
                                  Nonaktif / Diarsipkan
                                </span>
                              )}
                              {link.isActive && (
                                <span className="text-[9px] uppercase font-black tracking-wide px-2 py-0.5 rounded bg-green-50 border border-green-200 text-green-700">
                                  Aktif
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-slate-800 text-sm font-display tracking-tight hover:text-indigo-600 transition-colors">
                              {link.title}
                            </h4>
                            <code className="text-xs text-indigo-700 font-mono font-bold select-all break-all overflow-hidden bg-slate-50 border border-slate-100 rounded p-1 max-w-full">
                              {link.url}
                            </code>
                            {link.description && (
                              <p className="text-slate-500 text-[11px] leading-relaxed mt-0.5 font-sans">
                                {link.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            <button
                              onClick={() => handleCopyLink(link.url, link.id)}
                              className={`p-2.5 border rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer ${
                                copiedLinkId === link.id
                                  ? "bg-emerald-50 border-emerald-300 text-emerald-800 font-black"
                                  : "bg-white hover:bg-slate-50 border-slate-200 text-slate-600"
                              }`}
                              title="Salin Alamat Link"
                            >
                              {copiedLinkId === link.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-605" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            {link.isActive ? (
                              <a
                                href={link.url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-black rounded-xl transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                              >
                                Buka
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            ) : (
                              <button
                                disabled
                                className="px-4.5 py-2.5 bg-slate-100 border border-slate-200 text-slate-400 text-xs font-bold rounded-xl cursor-not-allowed flex items-center gap-1"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                Terkunci
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Admin inline management utility buttons */}
                      {isUnlocked && !isEditing && (
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs">
                          <span className="text-slate-400 text-[10px] font-mono">Dibuat: {new Date(link.updatedAt).toLocaleDateString("id-ID")}</span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleActive(link)}
                              className={`px-2.5 py-1 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                                link.isActive 
                                  ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100" 
                                  : "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                              }`}
                            >
                              {link.isActive ? "Sembunyikan Link" : "Aktifkan Link"}
                            </button>
                            <button
                              onClick={() => startEditLink(link)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-white hover:bg-slate-100 border border-slate-200 rounded text-slate-700 transition-colors cursor-pointer"
                            >
                              Edit Data
                            </button>
                            <button
                              onClick={() => handleDeleteLink(link.id)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded text-rose-705 transition-colors cursor-pointer"
                              title="Hapus tautan ini"
                            >
                              Hapus Tautan
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

          </div>

          {/* Locked / Admin Login Bento Form Box */}
          <div className="bg-white border border-slate-200 rounded-[2rem] p-6 sm:p-8 shadow-xs">
            {!isUnlocked ? (
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="max-w-md">
                  <h4 className="font-display font-black text-slate-800 text-md tracking-tight flex items-center gap-2">
                    <Lock className="w-4.5 h-4.5 text-slate-500" />
                    Panel Konfigurasi Operator (Ubah Link)
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Setiap pergantian semester atau pembaharuan tunnel Ngrok baru, Anda tidak perlu redeploy/edit kodingan. Cukup masukkan sandi operator sekolah (bawaan: <code>admin123</code>) di sini untuk mengubah links dari web secara instan.
                  </p>
                </div>
                <form onSubmit={handleVerifyPasscode} className="flex gap-2 w-full md:w-auto shrink-0">
                  <input
                    type="password"
                    placeholder="Masukkan sandi..."
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 w-full md:w-44 font-mono"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all cursor-pointer whitespace-nowrap active:scale-95"
                  >
                    Buka Kunci
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h4 className="font-display font-bold text-indigo-900 text-xs uppercase tracking-wider flex items-center gap-2">
                    <Unlock className="w-4 h-4 text-emerald-500" />
                    Akses Kelola Link Rapor Terbuka
                  </h4>
                  <p className="text-slate-500 text-[11px] leading-relaxed mt-0.5">
                    Anda sedang berada dalam mode kontrol penuh operator. Link alternatif, Ngrok, dan Kategori di atas dapat disunting secara real-time. Perubahan langsung tersimpan permanen di server sekolah.
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-250 px-4.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
                >
                  Keluar dari Mode Operator
                </button>
              </div>
            )}
            {passcodeError && <p className="text-rose-600 text-[10px] mt-2 font-bold font-mono">⚠️ {passcodeError}</p>}
          </div>

        </div>

        {/* RIGHT COLUMN: AI CONTEXT REMARKS GENERATOR & BULLETIN DECK (col-span-5) */}
        <div className="lg:col-span-5 flex flex-col gap-6 w-full">
          
          {/* Bento Box: School Official Announcements Bulletins */}
          <div className="bg-gradient-to-b from-slate-50 to-white border border-slate-200 rounded-[2rem] p-6 shadow-xs flex flex-col gap-4">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display font-black text-sm text-slate-800 tracking-tight flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-450 bg-rose-450 bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                </span>
                Mading & Pengumuman Operator
              </h3>
              <span className="text-[10px] bg-slate-200 text-slate-650 font-bold px-2.5 py-0.5 rounded-full font-mono">
                {announcements.length} Info
              </span>
            </div>

            {/* Admin Add Announcement Form inside Bento */}
            {isUnlocked && (
              <form onSubmit={handleAddAnnouncement} className="p-4 bg-indigo-50/40 border border-indigo-150 rounded-2xl flex flex-col gap-3 animate-fade-in text-xs">
                <span className="text-[9.5px] font-black text-indigo-900 uppercase">Buat Bulletin Baru (Operator)</span>
                <div>
                  <input
                    type="text"
                    required
                    placeholder="Judul Info..."
                    className="w-full bg-white border border-slate-250 rounded-lg p-2 text-xs font-bold"
                    value={newAnnTitle}
                    onChange={(e) => setNewAnnTitle(e.target.value)}
                  />
                </div>
                <div>
                  <textarea
                    required
                    placeholder="Isi pengumuman untuk para guru..."
                    className="w-full bg-white border border-slate-250 rounded-lg p-2 text-xs min-h-[60px]"
                    value={newAnnContent}
                    onChange={(e) => setNewAnnContent(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold self-end cursor-pointer"
                >
                  Kirim Pengumuman
                </button>
              </form>
            )}

            {announcements.length === 0 ? (
              <p className="text-xs text-slate-550 italic py-6 text-center">
                Belum ada pengumuman terbaru dari operator sekolah.
              </p>
            ) : (
              <div className="flex flex-col gap-3.5 max-h-[380px] overflow-y-auto pr-1">
                {announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 bg-white border border-slate-200 hover:border-indigo-200 rounded-2xl relative group transition-all"
                  >
                    {isUnlocked && (
                      <button
                        onClick={() => handleDeleteAnnouncement(ann.id)}
                        className="absolute top-2.5 right-2.5 text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                        title="Hapus Memo ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <header className="flex justify-between items-start gap-3 mb-1.5 pr-6">
                      <h4 className="font-bold text-xs text-slate-800 line-clamp-2 pr-2">
                        {ann.title}
                      </h4>
                      <span className="text-[9px] text-slate-400 font-mono font-medium shrink-0 pt-0.5">
                        {ann.date}
                      </span>
                    </header>
                    <p className="text-[11px] text-slate-600 leading-relaxed font-sans font-medium whitespace-pre-wrap break-words">
                      {ann.content}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="text-[10.5px] bg-indigo-50 border border-indigo-100 rounded-xl p-3.5 text-indigo-900 font-semibold leading-relaxed font-sans">
              💡 <strong>Tips Akses Ngrok:</strong> Jika browser memunculkan peringatan keselamatan ("ngrok warning page"), guru-guru dapat mengeklik tombol <strong>"Visit Site"</strong> atau melakukan bypass peringatan tersebut agar langsung diarahkan ke e-Rapor sekolah.
            </div>

          </div>

        </div>

      </div>

      {/* FOOTER OF BENTO DIRECTORY */}
      <footer className="mt-auto pt-8 border-t border-slate-200 flex flex-col sm:flex-row justify-between text-slate-400 text-xs px-2 gap-4">
        <p>© 2026 SMT Portal e-Rapor Terpadu SMPN 1 Manonjaya.</p>
        <p>Aplikasi Landing Page e-Rapor Serba Guna untuk Mempermudah Bapak/Ibu Guru.</p>
      </footer>

    </div>
  );
}
