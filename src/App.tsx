/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Menu, 
  X, 
  ChevronRight, 
  Calendar, 
  ExternalLink, 
  Newspaper,
  TrendingUp,
  Globe,
  Briefcase,
  Home as HomeIcon,
  Loader2,
  AlertCircle,
  ArrowUpDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Types
interface NewsItem {
  title: string;
  source: string;
  category: string;
  link: string;
  date: string;
  id: string;
}

interface RawSheetData {
  Judul: string;
  Link: string;
  Topik: string;
  "Published Date": string;
  [key: string]: any;
}

const CATEGORIES = [
  { id: 'home', name: 'Home', icon: HomeIcon },
  { id: 'PRM', name: 'PRM', icon: Newspaper },
  { id: 'Ekspor Halal', name: 'Ekspor Halal', icon: TrendingUp },
  { id: 'Industri Halal', name: 'Industri Halal', icon: Briefcase },
  { id: 'Kerja Sama Internasional', name: 'Kerja Sama Internasional', icon: Globe },
];

export default function App() {
  const [activeCategory, setActiveCategory] = useState('home');
  const [allNews, setAllNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const fetchNews = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('https://opensheet.elk.sh/1MFpbmC6peh-zftSiMXIofnPxHAPzL6L7rawa-70bmPY/DATA');
      if (!response.ok) throw new Error('Gagal mengambil data dari Google Sheet');
      
      const data: RawSheetData[] = await response.json();
      
      const transformedData: NewsItem[] = data.map((item, index) => {
        const judulFull = item.Judul || "";
        const titleParts = judulFull.split(" - ");
        const source = titleParts.length > 1 ? titleParts.pop()?.trim() || "Sumber" : "Sumber";
        const title = titleParts.join(" - ").trim() || judulFull;

        return {
          title: title,
          source: source,
          category: item.Topik || "Umum",
          link: item.Link || "#",
          date: item["Published Date"] || "",
          id: `${index}-${item.Link}`
        };
      });

      setAllNews(transformedData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  const filteredNews = useMemo(() => {
    let filtered = [...allNews];

    // Filter by category
    if (activeCategory !== 'home') {
      filtered = filtered.filter(item => item.category === activeCategory);
    }

    // Filter by search
    if (searchQuery) {
      filtered = filtered.filter(item => 
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Sort
    filtered.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      
      if (isNaN(dateA)) return 1;
      if (isNaN(dateB)) return -1;

      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [allNews, activeCategory, searchQuery, sortOrder]);

  const newsByCategory = useMemo(() => {
    const grouped: Record<string, NewsItem[]> = {};
    CATEGORIES.filter(c => c.id !== 'home').forEach(cat => {
      grouped[cat.id] = [...allNews]
        .filter(item => item.category === cat.id)
        .sort((a, b) => {
          const dateA = new Date(a.date).getTime();
          const dateB = new Date(b.date).getTime();
          if (isNaN(dateA)) return 1;
          if (isNaN(dateB)) return -1;
          return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
        })
        .slice(0, 6);
    });
    return grouped;
  }, [allNews, sortOrder]);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  const NewsCard = ({ item }: { item: NewsItem, key?: string }) => (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group bg-white rounded-2xl border border-slate-100 overflow-hidden hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 flex flex-col h-full"
    >
      <div className="p-6 flex flex-col flex-grow">
        <div className="flex items-center gap-2 mb-3">
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
            {item.category}
          </span>
          <span className="text-slate-400 text-xs">•</span>
          <span className="text-slate-500 text-xs font-medium">{item.source}</span>
        </div>
        
        <h3 className="text-lg font-bold text-slate-900 leading-snug group-hover:text-emerald-600 transition-colors line-clamp-3">
          {item.title}
        </h3>

        {item.date && (
          <div className="mt-6 flex items-center gap-1.5 text-slate-400 text-xs font-medium">
            <Calendar size={14} />
            <span>{formatDate(item.date)}</span>
          </div>
        )}
        
        <div className="mt-auto pt-4 border-t border-slate-50 flex items-center justify-end">
          <a 
            href={item.link} 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
          >
            Baca Berita
            <ExternalLink size={16} />
          </a>
        </div>
      </div>
    </motion.div>
  );

  const SectionHeader = ({ title, categoryId }: { title: string, categoryId?: string }) => (
    <div className="flex items-center justify-between mb-8">
      <div className="flex items-center gap-3">
        <div className="w-1.5 h-8 bg-emerald-500 rounded-full" />
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h2>
      </div>
      {categoryId && (
        <button 
          onClick={() => setActiveCategory(categoryId)}
          className="text-emerald-600 font-semibold text-sm hover:underline"
        >
          Lihat Semua
        </button>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-4">
        <Loader2 className="text-emerald-600 animate-spin" size={48} />
        <p className="text-slate-600 font-medium animate-pulse">Memuat berita syariah...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
          <AlertCircle className="text-red-500" size={40} />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Gagal Memuat Data</h2>
        <p className="text-slate-600 mb-8 max-w-md">{error}</p>
        <button 
          onClick={fetchNews}
          className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-slate-900">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <div className="flex items-center gap-8">
              <div 
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => {
                  setActiveCategory('home');
                  setSearchQuery('');
                }}
              >
                <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
                  <Newspaper className="text-white" size={24} />
                </div>
                <span className="text-xl font-black tracking-tighter text-slate-900">
                  BERITA<span className="text-emerald-600">SYARIAH</span>
                </span>
              </div>

              {/* Desktop Nav */}
              <div className="hidden lg:flex items-center gap-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setSearchQuery('');
                    }}
                    className={cn(
                      "px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                      activeCategory === cat.id 
                        ? "bg-emerald-50 text-emerald-700" 
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text"
                  placeholder="Cari berita..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-slate-100 border-transparent focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 rounded-xl text-sm w-64 transition-all outline-none"
                />
              </div>

              <button
                onClick={() => setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest')}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-200 transition-all"
                title={sortOrder === 'newest' ? "Urutkan: Terlama" : "Urutkan: Terbaru"}
              >
                <ArrowUpDown size={18} className={cn(sortOrder === 'oldest' && "rotate-180 transition-transform")} />
                <span className="hidden sm:inline">
                  {sortOrder === 'newest' ? 'Terbaru' : 'Terlama'}
                </span>
              </button>
              
              <button 
                className="lg:hidden p-2 text-slate-600"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-white border-b border-slate-200 overflow-hidden"
            >
              <div className="px-4 pt-2 pb-6 space-y-1">
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text"
                    placeholder="Cari berita..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 border-transparent rounded-xl text-sm outline-none"
                  />
                </div>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setSearchQuery('');
                      setIsMenuOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all",
                      activeCategory === cat.id 
                        ? "bg-emerald-50 text-emerald-700" 
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <cat.icon size={18} />
                    {cat.name}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      {activeCategory === 'home' && !searchQuery && (
        <div className="relative bg-slate-900 py-24 overflow-hidden">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#10b981,transparent_70%)]" />
          </div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight mb-6">
                Portal Ekonomi <span className="text-emerald-400">Syariah</span>
              </h1>
              <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
                Agregasi berita terkini seputar industri halal, ekspor, dan perkembangan ekonomi syariah di Indonesia dan Internasional.
              </p>
            </motion.div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {activeCategory === 'home' && !searchQuery ? (
          <div className="space-y-16">
            {/* Category Sections */}
            {CATEGORIES.filter(c => c.id !== 'home').map(cat => (
              <div key={cat.id}>
                <SectionHeader title={cat.name} categoryId={cat.id} />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {newsByCategory[cat.id]?.map(item => (
                    <NewsCard key={item.id} item={item} />
                  ))}
                </div>
                {(!newsByCategory[cat.id] || newsByCategory[cat.id].length === 0) && (
                  <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <p className="text-slate-400 text-sm">Belum ada berita untuk kategori ini.</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div>
            <SectionHeader 
              title={searchQuery ? `Hasil Pencarian: "${searchQuery}"` : CATEGORIES.find(c => c.id === activeCategory)?.name || 'Berita'} 
            />
            
            {filteredNews.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <AnimatePresence mode="popLayout">
                  {filteredNews.map(item => (
                    <NewsCard key={item.id} item={item} />
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="text-center py-24 bg-white rounded-3xl border border-slate-100">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Search className="text-slate-300" size={40} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">Tidak ada berita ditemukan</h3>
                <p className="text-slate-500">Coba gunakan kata kunci lain atau pilih kategori yang berbeda.</p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
                  <Newspaper className="text-white" size={18} />
                </div>
                <span className="text-lg font-black tracking-tighter text-slate-900">
                  BERITA<span className="text-emerald-600">SYARIAH</span>
                </span>
              </div>
              <p className="text-slate-500 max-w-sm leading-relaxed">
                Portal agregasi berita ekonomi syariah terpercaya. Menyajikan informasi terkini dari berbagai sumber terpercaya untuk mendukung ekosistem halal Indonesia.
              </p>
            </div>
            
            <div>
              <h4 className="font-bold text-slate-900 mb-6">Kategori</h4>
              <ul className="space-y-4">
                {CATEGORIES.slice(1).map(cat => (
                  <li key={cat.id}>
                    <button 
                      onClick={() => setActiveCategory(cat.id)}
                      className="text-slate-500 hover:text-emerald-600 transition-colors text-sm"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 mb-6">Tautan</h4>
              <ul className="space-y-4">
                <li><a href="#" className="text-slate-500 hover:text-emerald-600 transition-colors text-sm">Tentang Kami</a></li>
                <li><a href="#" className="text-slate-500 hover:text-emerald-600 transition-colors text-sm">Kebijakan Privasi</a></li>
                <li><a href="#" className="text-slate-500 hover:text-emerald-600 transition-colors text-sm">Kontak</a></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-400 text-xs">
              © {new Date().getFullYear()} Berita Syariah. Data disediakan oleh Google Sheets.
            </p>
            <div className="flex items-center gap-6">
              <a href="#" className="text-slate-400 hover:text-slate-600 transition-colors">
                <ExternalLink size={16} />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
