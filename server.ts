import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Gemini SDK safely if API Key exists
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Data storage configuration
const DATA_FILE = path.join(process.cwd(), "e_rapor_data.json");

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

const DEFAULT_DATA: PortalData = {
  links: [
    {
      id: "link-1",
      category: "kurikulum_merdeka",
      title: "e-Rapor Kurikulum Merdeka (Server Utama)",
      url: "http://192.168.1.100:8101",
      description: "Server Utama e-Rapor Kurikulum Merdeka di jaringan lokal sekolah. Gunakan jika komputer Anda terhubung ke Wi-Fi sekolah.",
      isActive: true,
      updatedAt: new Date().toISOString()
    },
    {
      id: "link-2",
      category: "backup_ip",
      title: "e-Rapor Kurikulum Merdeka (Link Alternatif Cloud/Ngrok)",
      url: "https://erapor.SMPN1Manonjaya.sch.id",
      description: "Server cadangan berbasis cloud/tunnels. Bisa diakses dari rumah masing-masing guru tanpa harus terhubung Wi-Fi sekolah.",
      isActive: true,
      updatedAt: new Date().toISOString()
    },
    {
      id: "link-4",
      category: "panduan",
      title: "Buku Panduan Penilaian & Pengisian Deskripsi (Mendikbudristek)",
      url: "https://ditpsmp.kemdikbud.go.id/panduan-pembelajaran-dan-asesmen-kurikulum-merdeka/",
      description: "Dokumen panduan resmi metode asesmen formatif, sumatif, dan teknis penyusunan deskripsi capaian kompetensi.",
      isActive: true,
      updatedAt: new Date().toISOString()
    }
  ],
  announcements: [
    {
      id: "ann-1",
      title: "⚠️ Jadwal Batas Akhir Unggah Nilai Semester Genap",
      content: "Mohon diperhatikan Bapak/Ibu Wali Kelas dan Guru Mata Pelajaran. Batas akhir pengisian nilai e-Rapor dan pengiriman nilai ke server pusat diperpanjang hingga tanggal 3 Juni 2026 pukul 23:59 WIB. Setelah tanggal tersebut, portal akan dikunci oleh operator untuk sinkronisasi nilai nasional.",
      date: "2026-05-22"
    },
    {
      "id": "ann-2",
      "title": "💡 Tips Mengatasi E-Rapor 'Loading Terlalu Lama'",
      "content": "Apabila saat mengunggah nilai excel sistem e-rapor mengalami hang atau loading lama, harap cek ukuran file dan bersihkan cache browser Anda atau gunakan link alternatif cloud di atas.",
      "date": "2026-05-21"
    }
  ]
};

// Ensure data file exists with default schema
function loadData(): PortalData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(content);
    }
  } catch (error) {
    console.error("Error loading data file, falling back to defaults:", error);
  }
  // Write default data if not exists
  saveData(DEFAULT_DATA);
  return DEFAULT_DATA;
}

function saveData(data: PortalData) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to write data file:", error);
  }
}

// Middleware
app.use(express.json());

// Passcode verification helper
const ADMIN_PASSCODE = "admin123";
function checkAdminAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers["x-admin-passcode"];
  if (authHeader === ADMIN_PASSCODE) {
    next();
  } else {
    res.status(401).json({ error: "Akses ditolak. Passcode operator sekolah tidak valid." });
  }
}

// API Routes

// 1. Get Portal Data
app.get("/api/portal-data", (req, res) => {
  const data = loadData();
  res.json(data);
});

// 2. Add Link
app.post("/api/links", checkAdminAuth, (req, res) => {
  const { category, title, url, description } = req.body;
  if (!category || !title || !url) {
    return res.status(400).json({ error: "Kategori, Judul, dan URL wajib diisi." });
  }

  const data = loadData();
  const newLink: Link = {
    id: "link-" + Date.now(),
    category,
    title,
    url,
    description: description || "",
    isActive: true,
    updatedAt: new Date().toISOString()
  };

  data.links.unshift(newLink);
  saveData(data);
  res.status(201).json(newLink);
});

// 3. Edit Link
app.put("/api/links/:id", checkAdminAuth, (req, res) => {
  const { id } = req.params;
  const { category, title, url, description, isActive } = req.body;

  const data = loadData();
  const linkIndex = data.links.findIndex(l => l.id === id);
  if (linkIndex === -1) {
    return res.status(404).json({ error: "Link tidak ditemukan." });
  }

  const existing = data.links[linkIndex];
  data.links[linkIndex] = {
    ...existing,
    category: category !== undefined ? category : existing.category,
    title: title !== undefined ? title : existing.title,
    url: url !== undefined ? url : existing.url,
    description: description !== undefined ? description : existing.description,
    isActive: isActive !== undefined ? isActive : existing.isActive,
    updatedAt: new Date().toISOString()
  };

  saveData(data);
  res.json(data.links[linkIndex]);
});

// 4. Delete Link
app.delete("/api/links/:id", checkAdminAuth, (req, res) => {
  const { id } = req.params;
  const data = loadData();
  const initialCount = data.links.length;
  data.links = data.links.filter(l => l.id !== id);

  if (data.links.length === initialCount) {
    return res.status(404).json({ error: "Link tidak ditemukan." });
  }

  saveData(data);
  res.json({ message: "Link berhasil dihapus" });
});

// 5. Add Announcement
app.post("/api/announcements", checkAdminAuth, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: "Judul dan isi pengumuman wajib diisi." });
  }

  const data = loadData();
  const newAnn: Announcement = {
    id: "ann-" + Date.now(),
    title,
    content,
    date: new Date().toISOString().substring(0, 10)
  };

  data.announcements.unshift(newAnn);
  saveData(data);
  res.status(201).json(newAnn);
});

// 6. Delete Announcement
app.delete("/api/announcements/:id", checkAdminAuth, (req, res) => {
  const { id } = req.params;
  const data = loadData();
  const initialCount = data.announcements.length;
  data.announcements = data.announcements.filter(a => a.id !== id);

  if (data.announcements.length === initialCount) {
    return res.status(404).json({ error: "Pengumuman tidak ditemukan." });
  }

  saveData(data);
  res.json({ message: "Pengumuman berhasil dihapus" });
});

// 7. Verify Passcode
app.post("/api/admin/verify", (req, res) => {
  const { passcode } = req.body;
  if (passcode === ADMIN_PASSCODE) {
    res.json({ success: true });
  } else {
    res.status(400).json({ success: false, error: "Passcode operator sekolah salah!" });
  }
});

// Server configuration - Vite middleware integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server Portal E-Rapor Terpusat berjalan pada http://0.0.0.0:${PORT}`);
  });
}

startServer();
