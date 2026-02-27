import React, { useState, useEffect, useRef } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import {
  Search, Menu, User, LayoutDashboard, PenSquare, BookOpen,
  CreditCard, Settings, LogOut, ChevronRight, Zap,
  TrendingUp, Users, Eye, DollarSign, MessageSquare,
  Share2, ThumbsUp, ThumbsDown, ShieldAlert, Upload,
  CheckCircle2, AlertCircle, Play, Pause, Image, Plus,
  Link as LinkIcon, Video, Bold, Italic, Heading, Quote, List,
  Underline as UnderlineIcon, Strikethrough, Columns
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Role, User as UserType, Article, Comment, Transaction } from './types';

// --- Utility ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const getYoutubeId = (url: string) => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

const calculateReadabilityScore = (text: string) => {
  if (!text) return { score: 0, label: 'N/A', color: 'text-muted' };

  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const words = text.split(/\s+/).filter(w => w.trim().length > 0);
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);

  if (words.length === 0) return { score: 0, label: 'N/A', color: 'text-muted' };

  const avgSentenceLength = words.length / (sentences.length || 1);
  const avgWordLength = words.reduce((acc, word) => acc + word.length, 0) / words.length;

  let score = 100;

  // Sentence length penalty (ideal 15-20)
  if (avgSentenceLength > 20) score -= (avgSentenceLength - 20) * 1.5;

  // Word complexity penalty (avg length)
  if (avgWordLength > 5) score -= (avgWordLength - 5) * 8;

  // Structure penalty (paragraph density)
  const wordsPerParagraph = words.length / (paragraphs.length || 1);
  if (wordsPerParagraph > 120) score -= 10;

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));

  let label = 'High Clarity';
  let color = 'text-green-400';

  if (finalScore < 40) {
    label = 'Complex / Academic';
    color = 'text-red-400';
  } else if (finalScore < 75) {
    label = 'Standard / Professional';
    color = 'text-amber-400';
  }

  return { score: finalScore, label, color };
};

const formatRelativeTime = (dateString: string) => {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString; // Return original if not a valid date (for mock data)

    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 30) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;

    return date.toLocaleDateString();
  } catch (e) {
    return dateString;
  }
};

const MarkdownRenderer = ({ content }: { content: string }) => {
  return (
    <div className="markdown-body prose prose-invert max-w-none text-text leading-relaxed text-lg">
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          a: ({ href, children }) => {
            const youtubeId = href ? getYoutubeId(href) : null;
            if (youtubeId) {
              return (
                <div className="my-8 aspect-video rounded-xl overflow-hidden border border-border bg-black shadow-2xl">
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${youtubeId}`}
                    title="YouTube video player"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              );
            }
            return (
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                {children}
              </a>
            );
          },
          p: ({ children }) => <p className="mb-6">{children}</p>,
          h1: ({ children }) => <h1 className="text-3xl font-bold text-white mt-10 mb-6">{children}</h1>,
          h2: ({ children }) => <h2 className="text-2xl font-bold text-white mt-8 mb-4">{children}</h2>,
          h3: ({ children }) => <h3 className="text-xl font-bold text-white mt-6 mb-3">{children}</h3>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-accent pl-6 py-2 italic text-muted my-8 bg-accent/5 rounded-r-lg">
              {children}
            </blockquote>
          ),
          ul: ({ children }) => <ul className="list-disc pl-6 mb-6 space-y-2">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-6 mb-6 space-y-2">{children}</ol>,
        }}
      >
        {content}
      </Markdown>
    </div>
  );
};

// --- Mock Data ---
const MOCK_USER: UserType = {
  id: 'u1',
  name: 'Juan dela Cruz',
  displayName: '@juandc',
  email: 'juan@example.ph',
  role: 'contributor',
  profession: 'Journalist & Educator',
  bio: 'Dedicated to sharing deep insights on Philippine education and business trends. Passionate about empowering the next generation of Filipino professionals through knowledge exchange.',
  avatar: 'JD'
};

const MOCK_ARTICLES: Article[] = [
  {
    id: 'a1',
    title: 'Internationalising Philippine Higher Education: The EDCOM II Report',
    body: `The British Council is committed to fostering connections that enhance education quality, inclusion, innovation, and sustainability. We support the Philippines' aspiration to internationalise its higher education sector, ensuring that graduates are globally competitive.

## Key Findings from EDCOM II

The report highlights the increasing collaborations between foreign institutions and the Philippines, aligning with our shared goal of strengthening the country's higher education and research ecosystem.

> "We strongly resonate with EDCOM II's recommendation for a comprehensive strategic plan to advance transnational education (TNE) and internationalisation while safeguarding educational standards."

### Future Outlook

Additionally, we recognise the report's call for policies that enable foreign faculty and researchers to contribute to research and innovation initiatives.

[Watch the EDCOM II Summary](https://www.youtube.com/watch?v=dQw4w9WgXcQ)

- Policy alignment
- Resource allocation
- Global competitiveness`,
    authorId: 'u1',
    authorName: 'Juan dela Cruz',
    topic: 'Education',
    accessType: 'paid',
    price: 1.50,
    reads: 128,
    earnings: 45.60,
    likes: 42,
    dislikes: 3,
    date: 'Feb 28, 2026',
    image: 'https://picsum.photos/seed/edu/800/400'
  },
  {
    id: 'a2',
    title: '5 Business Trends Reshaping Manila in 2025',
    body: 'Manila is seeing a massive shift in how local businesses operate...',
    authorId: 'u1',
    authorName: 'Juan dela Cruz',
    topic: 'Business',
    accessType: 'paid',
    price: 0.75,
    reads: 210,
    earnings: 89.25,
    likes: 156,
    dislikes: 12,
    date: 'Feb 25, 2026',
    image: 'https://picsum.photos/seed/biz/800/400'
  },
  {
    id: 'a3',
    title: 'Getting Your First Government Job in the Philippines',
    body: 'A step-by-step guide to navigating the civil service exam and application process...',
    authorId: 'u1',
    authorName: 'Juan dela Cruz',
    topic: 'Employment',
    accessType: 'free',
    reads: 540,
    earnings: 0,
    likes: 89,
    dislikes: 5,
    date: 'Feb 20, 2026',
    image: 'https://picsum.photos/seed/job/800/400'
  }
];

const CHART_DATA = [
  { name: 'Business', value: 400 },
  { name: 'Employment', value: 300 },
  { name: 'Education', value: 200 },
  { name: 'Politics', value: 278 },
];

// --- Components ---

const Button = ({
  children,
  className,
  variant = 'outline',
  size = 'md',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost' | 'paypal' | 'danger', size?: 'sm' | 'md' | 'lg' }) => {
  const variants = {
    primary: 'bg-accent text-black border-accent hover:bg-white hover:border-white font-semibold',
    outline: 'border-border text-text hover:border-accent hover:text-accent',
    ghost: 'border-transparent text-muted hover:text-accent',
    paypal: 'bg-[#003087] text-white border-[#003087] hover:bg-[#004099] font-bold',
    danger: 'border-red-500/30 text-red-500 hover:bg-red-500/10'
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-[10px]',
    md: 'px-5 py-2.5 text-[11px]',
    lg: 'px-8 py-3.5 text-[13px]'
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md border transition-all cursor-pointer font-mono tracking-widest uppercase',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

const Card = ({ children, className, hoverable, ...props }: React.HTMLAttributes<HTMLDivElement> & { hoverable?: boolean }) => (
  <div
    className={cn(
      'bg-card border border-border rounded-xl p-5',
      hoverable && 'transition-all hover:border-muted hover:-translate-y-0.5 cursor-pointer',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

const Badge = ({ children, variant = 'topic' }: { children: React.ReactNode, variant?: 'free' | 'paid' | 'topic' }) => {
  const styles = {
    free: 'bg-green-500/10 text-green-400 border-green-500/20',
    paid: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    topic: 'bg-dark text-muted border-border'
  };
  return (
    <span className={cn('px-2 py-0.5 rounded-full border text-[9px] font-mono tracking-wider uppercase', styles[variant])}>
      {children}
    </span>
  );
};

const ImageUpload = ({
  image,
  uploading,
  onUpload,
  onRemove
}: {
  image: string | null,
  uploading: boolean,
  onUpload: (file: File) => void,
  onRemove: () => void
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
    }
    // Reset input so same file can be uploaded again if removed
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full">
      <input
        type="file"
        accept="image/*"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileChange}
      />

      {image ? (
        <div className="relative group">
          <img src={image} alt="Preview" className="w-full h-auto rounded-lg border border-border bg-dark/50" referrerPolicy="no-referrer" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 rounded-lg">
            <Button size="sm" onClick={() => fileInputRef.current?.click()}>Change</Button>
            <Button variant="danger" size="sm" onClick={onRemove}>Remove</Button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={cn(
            "aspect-video rounded-xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center text-muted hover:border-accent hover:text-accent hover:bg-accent/5 transition-all cursor-pointer bg-dark/40 group relative overflow-hidden",
            uploading && "opacity-50 cursor-wait"
          )}
        >
          {/* Decorative background element */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
            <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)', backgroundSize: '24px 24px' }} />
          </div>

          {uploading ? (
            <div className="flex flex-col items-center gap-3 relative z-10">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-accent" />
              <span className="font-mono text-[10px] tracking-[0.2em] uppercase animate-pulse text-accent">Processing Media...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center relative z-10">
              <div className="relative mb-4 group-hover:scale-110 transition-transform duration-300">
                <div className="w-16 h-16 rounded-2xl bg-border/10 flex items-center justify-center group-hover:bg-accent/10 transition-colors">
                  <Image size={32} className="opacity-20 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-accent flex items-center justify-center text-black shadow-lg scale-0 group-hover:scale-100 transition-transform duration-300 delay-75">
                  <Plus size={14} strokeWidth={3} />
                </div>
              </div>
              <h4 className="text-white font-medium mb-1 group-hover:text-accent transition-colors">Add a cover image</h4>
              <p className="text-[11px] text-muted mb-4">Drag and drop or click to browse</p>
              <div className="flex gap-2">
                <span className="px-2 py-1 rounded bg-border/20 text-[9px] font-mono tracking-wider uppercase">JPG</span>
                <span className="px-2 py-1 rounded bg-border/20 text-[9px] font-mono tracking-wider uppercase">PNG</span>
                <span className="px-2 py-1 rounded bg-border/20 text-[9px] font-mono tracking-wider uppercase">WEBP</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// --- Screens ---

const LandingScreen = ({ onNavigate }: { onNavigate: (s: string) => void }) => (
  <div className="min-h-screen flex flex-col">
    <div className="relative flex-1 flex flex-col items-center justify-center text-center px-6 py-20 overflow-hidden">
      {/* Grid Background */}
      <div className="absolute inset-0 opacity-10 pointer-events-none"
        style={{ backgroundImage: 'linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)', backgroundSize: '60px 60px' }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-accent/5 via-transparent to-transparent" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 max-w-4xl"
      >
        <span className="font-mono text-[10px] tracking-[0.4em] text-muted uppercase mb-6 block">Philippine Knowledge Platform</span>
        <h1 className="font-display text-[clamp(80px,15vw,160px)] leading-[0.9] text-white tracking-[0.1em] mb-4 drop-shadow-2xl">EYE</h1>
        <p className="font-serif italic text-lg md:text-xl text-muted max-w-lg mx-auto mb-12 leading-relaxed">
          Where contributors earn, readers discover, and knowledge flows freely — powered by your community.
        </p>

        <div className="flex flex-wrap justify-center gap-4">
          <Button variant="primary" size="lg" onClick={() => onNavigate('auth-signup')}>Start Writing ↗</Button>
          <Button size="lg" onClick={() => onNavigate('reader')}>Browse Articles</Button>
          <Button size="lg" onClick={() => onNavigate('pricing')}>View Plans</Button>
        </div>
      </motion.div>

      <div className="absolute bottom-10 flex flex-col items-center gap-2 font-mono text-[9px] tracking-widest text-muted uppercase">
        <div className="w-px h-10 bg-gradient-to-b from-border to-transparent animate-pulse" />
        scroll
      </div>
    </div>

    <section className="max-w-6xl mx-auto px-6 py-24 w-full">
      <div className="flex items-center gap-4 mb-12">
        <span className="font-mono text-[10px] tracking-[0.3em] text-muted uppercase whitespace-nowrap">Why EYE</span>
        <div className="h-px w-full bg-border" />
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {[
          { icon: '⛽', title: 'Real-Time Earnings', desc: 'Watch your earnings pump up like a gas meter — live, instant, and satisfying. Powered by PayPal.' },
          { icon: '📰', title: 'Your Content, Your Price', desc: 'Set your own paywall on each article. Readers pay what you decide. You keep the majority.' },
          { icon: '🌏', title: 'Philippine-First', desc: 'Education, employment, business — built for topics that matter to our local communities.' }
        ].map((f, i) => (
          <Card key={i} className="p-8">
            <div className="text-3xl mb-4">{f.icon}</div>
            <h3 className="font-display text-2xl tracking-wider text-white mb-2">{f.title}</h3>
            <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
          </Card>
        ))}
      </div>
    </section>
  </div>
);

const DashboardScreen = ({ onNavigate }: { onNavigate: (s: string, data?: any) => void }) => {
  const [pumping, setPumping] = useState(false);
  const [total, setTotal] = useState(250.00);
  const [session, setSession] = useState(0.00);
  const [rate, setRate] = useState(0.05);
  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: 't1', time: '10:42', message: 'Reader unlocked "Tech Trends 2025"', amount: 0.50 },
    { id: 't2', time: '10:38', message: 'New subscriber via your article', amount: 1.20 },
  ]);

  useEffect(() => {
    let interval: any;
    if (pumping) {
      interval = setInterval(() => {
        const inc = rate * (0.8 + Math.random() * 0.4);
        setTotal(t => t + inc);
        setSession(s => s + inc);

        if (Math.random() > 0.9) {
          const now = new Date();
          const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
          setTransactions(prev => [
            { id: Date.now().toString(), time, message: 'Micro-payment received', amount: parseFloat((Math.random() * 0.5).toFixed(2)) },
            ...prev.slice(0, 4)
          ]);
        }
      }, 150);
    }
    return () => clearInterval(interval);
  }, [pumping, rate]);

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-56px)]">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-dark border-r border-border p-6 flex-shrink-0">
        <div className="mb-8">
          <span className="font-mono text-[9px] tracking-[0.3em] text-muted uppercase mb-4 block">Menu</span>
          <nav className="space-y-1">
            <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg bg-card text-accent border border-border text-sm font-medium">
              <LayoutDashboard size={16} /> Dashboard
            </button>
            <button onClick={() => onNavigate('compose')} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-muted hover:bg-card hover:text-text transition-colors text-sm">
              <PenSquare size={16} /> New Article
            </button>
            <button onClick={() => onNavigate('reader')} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-muted hover:bg-card hover:text-text transition-colors text-sm">
              <BookOpen size={16} /> Browse Feed
            </button>
            <button onClick={() => onNavigate('pricing')} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-muted hover:bg-card hover:text-text transition-colors text-sm">
              <CreditCard size={16} /> My Plan
            </button>
          </nav>
        </div>

        <div>
          <span className="font-mono text-[9px] tracking-[0.3em] text-muted uppercase mb-4 block">Topics</span>
          <div className="space-y-1">
            {['Business', 'Education', 'Employment', 'Politics'].map(topic => (
              <button key={topic} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-muted hover:bg-card hover:text-text transition-colors text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-border" /> {topic}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-10">
        <div className="mb-8">
          <h2 className="font-display text-3xl tracking-widest text-white mb-1 uppercase">Dashboard</h2>
          <p className="text-xs text-muted">Your contributor overview — Juan dela Cruz</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Earnings', value: `$${total.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, sub: '↑ 12% this week', color: 'text-amber-400' },
            { label: 'Articles Posted', value: '31', sub: '10 paid · 21 free', color: 'text-green-400' },
            { label: 'Followers', value: '10', sub: '+2 this month' },
            { label: 'Total Readers', value: '31', sub: 'across all articles' }
          ].map((s, i) => (
            <Card key={i} className="relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-0.5 bg-border" />
              <div className="font-mono text-[9px] tracking-widest text-muted uppercase mb-2">{s.label}</div>
              <div className={cn('font-display text-4xl tracking-wider text-white', s.color)}>{s.value}</div>
              <div className="text-[10px] text-muted mt-1">{s.sub}</div>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <Card className="lg:col-span-2 h-[300px]">
            <div className="font-mono text-[10px] tracking-widest text-muted uppercase mb-6">Earnings by Category</div>
            <ResponsiveContainer width="100%" height="80%">
              <BarChart data={CHART_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#242424" vertical={false} />
                <XAxis dataKey="name" stroke="#555" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#555" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161616', border: '1px solid #242424', borderRadius: '8px' }}
                  itemStyle={{ color: '#e8d5b0', fontSize: '12px' }}
                />
                <Bar dataKey="value" fill="#e8d5b0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card className="flex flex-col justify-center items-center text-center">
            <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center text-accent mb-4">
              <Zap size={32} />
            </div>
            <h4 className="font-display text-xl tracking-widest text-white mb-2 uppercase">Pro Status</h4>
            <p className="text-xs text-muted mb-6">You are currently on the Author plan. Upgrade to Pro for 50 articles/day.</p>
            <Button variant="primary" size="sm" onClick={() => onNavigate('pricing')}>Upgrade Now</Button>
          </Card>
        </div>

        {/* Earnings Pump Panel */}
        <div className="bg-[#060606] border border-[#1a1a1a] rounded-2xl p-6 mb-8 relative overflow-hidden">
          <div className="absolute inset-0 opacity-[0.02] pointer-events-none"
            style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, #00ff88 3px, #00ff88 4px)' }}
          />

          <div className="flex items-center justify-between mb-6">
            <div className="font-mono text-[10px] tracking-[0.4em] text-[#444] uppercase">◉ Earnings Pump — Live Feed</div>
            <div className="flex items-center gap-2 font-mono text-[9px] tracking-widest text-[#444]">
              <div className={cn('w-2 h-2 rounded-full transition-all duration-300', pumping ? 'bg-green-500 shadow-[0_0_8px_#00ff88] animate-pulse' : 'bg-[#333]')} />
              {pumping ? 'LIVE' : 'IDLE'}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <div className="bg-[#0a120a] border border-green-500/10 rounded-lg p-4 relative overflow-hidden">
              <div className="font-mono text-[8px] tracking-[0.3em] text-green-500/40 uppercase mb-2">Total Earnings</div>
              <div className="font-mono text-4xl font-black text-green-500 tracking-tighter flex items-baseline gap-1">
                <span className="text-xl opacity-50">$</span>
                <motion.span key={total.toFixed(2)}>{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</motion.span>
              </div>
            </div>
            <div className="bg-[#0a120a] border border-amber-500/10 rounded-lg p-4 relative overflow-hidden">
              <div className="font-mono text-[8px] tracking-[0.3em] text-amber-500/40 uppercase mb-2">Session Earned</div>
              <div className="font-mono text-4xl font-black text-amber-500 tracking-tighter flex items-baseline gap-1">
                <span className="text-xl opacity-50">+$</span>
                <motion.span key={session.toFixed(2)}>{session.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</motion.span>
              </div>
            </div>
          </div>

          <div className="h-1 bg-[#111] rounded-full overflow-hidden mb-6">
            {pumping && (
              <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-green-500 to-transparent animate-flow" />
            )}
          </div>

          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="flex gap-2">
              {[
                { label: 'TRICKLE', val: 0.02, color: 'text-amber-500 border-amber-500/30' },
                { label: 'STEADY', val: 0.05, color: 'text-green-500 border-green-500/30' },
                { label: 'FLOOD', val: 0.12, color: 'text-red-500 border-red-500/30' }
              ].map(r => (
                <button
                  key={r.label}
                  onClick={() => setRate(r.val)}
                  className={cn(
                    'px-3 py-1.5 rounded border font-mono text-[9px] tracking-widest transition-all',
                    rate === r.val ? r.color + ' bg-white/5' : 'text-[#444] border-[#222]'
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <button
              onMouseDown={() => setPumping(true)}
              onMouseUp={() => setPumping(false)}
              onMouseLeave={() => setPumping(false)}
              className={cn(
                'flex-1 w-full py-4 rounded-xl border font-mono text-xs tracking-[0.3em] font-bold transition-all select-none',
                pumping
                  ? 'bg-green-500/10 border-green-500 text-green-500 shadow-[0_0_20px_rgba(0,255,136,0.15)]'
                  : 'bg-[#111] border-[#2a2a2a] text-[#555]'
              )}
            >
              {pumping ? '◼ PUMPING...' : '▶ HOLD TO PUMP'}
            </button>
          </div>

          <div className="mt-6 pt-6 border-t border-[#1a1a1a]">
            <div className="font-mono text-[8px] tracking-[0.3em] text-[#333] mb-4 uppercase">◉ Live Transaction Feed</div>
            <div className="space-y-2">
              {transactions.map(t => (
                <div key={t.id} className="flex justify-between items-center text-[11px] font-mono">
                  <div className="flex items-center gap-3">
                    <span className="text-[#333]">{t.time}</span>
                    <span className="text-[#555]">{t.message}</span>
                  </div>
                  <span className="text-amber-500">+${t.amount.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Article Manager */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-display text-lg tracking-widest text-white uppercase">My Articles</h3>
          <Button variant="primary" size="sm" onClick={() => onNavigate('compose')}>+ New Article</Button>
        </div>

        <Card className="p-0 overflow-hidden">
          {MOCK_ARTICLES.map((article, i) => (
            <div key={article.id} className={cn('p-5 flex flex-col md:flex-row justify-between items-start gap-4', i !== MOCK_ARTICLES.length - 1 && 'border-bottom border-border')}>
              <div className="flex-1">
                <h4 onClick={() => onNavigate('reader')} className="text-white font-medium hover:text-accent cursor-pointer transition-colors mb-2">{article.title}</h4>
                <div className="flex flex-wrap gap-3 items-center">
                  <Badge variant={article.accessType === 'paid' ? 'paid' : 'free'}>
                    {article.accessType === 'paid' ? `PAID • $${article.price}` : 'FREE'}
                  </Badge>
                  <Badge>{article.topic}</Badge>
                  <span className="text-[11px] text-muted">{article.reads} reads</span>
                  <div className="flex items-center gap-1 text-[11px] text-muted">
                    <ThumbsUp size={10} className="text-green-500/50" />
                    <span>{article.likes}</span>
                  </div>
                  {article.earnings > 0 && <span className="text-[11px] text-muted">${article.earnings} earned</span>}
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => onNavigate('compose', article)}>Edit</Button>
                <Button size="sm">Hide</Button>
              </div>
            </div>
          ))}
        </Card>
      </main>
    </div>
  );
};

const ComposeScreen = ({ user, onNavigate, editingArticle }: { user: UserType, onNavigate: (s: string) => void, editingArticle: Article | null }) => {
  const [access, setAccess] = useState<'free' | 'paid'>(editingArticle?.accessType || 'free');
  const [image, setImage] = useState<string | null>(editingArticle?.image || null);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState(editingArticle?.title || '');
  const [body, setBody] = useState(editingArticle?.body || '');
  const [showPreview, setShowPreview] = useState(false);
  const [topic, setTopic] = useState(editingArticle?.topic || 'Business');
  const [price, setPrice] = useState(editingArticle?.price?.toString() || '1.50');
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [splitView, setSplitView] = useState(false);

  const [modalType, setModalType] = useState<'link' | 'video' | null>(null);
  const [modalUrl, setModalUrl] = useState('');
  const [modalText, setModalText] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load draft on mount
  useEffect(() => {
    if (editingArticle) return; // Don't load draft if editing an existing article

    const savedDraft = localStorage.getItem('eye_article_draft');
    if (savedDraft) {
      try {
        const { title: savedTitle, body: savedBody, topic: savedTopic, access: savedAccess, price: savedPrice, image: savedImage } = JSON.parse(savedDraft);
        if (savedTitle) setTitle(savedTitle);
        if (savedBody) setBody(savedBody);
        if (savedTopic) setTopic(savedTopic);
        if (savedAccess) setAccess(savedAccess);
        if (savedPrice) setPrice(savedPrice);
        if (savedImage) setImage(savedImage);
        setLastSaved('Draft loaded');
      } catch (e) {
        console.error('Failed to parse draft', e);
      }
    }
  }, [editingArticle]);

  // Auto-save every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const draft = { title, body, topic, access, price, image };
      localStorage.setItem('eye_article_draft', JSON.stringify(draft));
      const now = new Date();
      setLastSaved(`Saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    }, 30000);

    return () => clearInterval(interval);
  }, [title, body, topic, access, price, image]);

  const handlePublish = () => {
    localStorage.removeItem('eye_article_draft');
    onNavigate('dashboard');
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();
      setImage(data.url);
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const insertText = (before: string, after: string = '') => {
    if (!textareaRef.current) return;
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const text = textareaRef.current.value;
    const selected = text.substring(start, end);
    const newText = text.substring(0, start) + before + selected + after + text.substring(end);
    setBody(newText);

    // Set focus back and selection
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(start + before.length, start + before.length + selected.length);
      }
    }, 0);
  };

  const handleModalSubmit = () => {
    if (!modalUrl) return;
    if (modalType === 'link') {
      insertText(`[${modalText || modalUrl}](`, `)`);
    } else if (modalType === 'video') {
      insertText(`[youtube](`, `)`);
      // For youtube we just insert the link in a way our renderer understands
      setBody(prev => prev.replace('[youtube]()', `[Watch Video](${modalUrl})`));
    }
    setModalType(null);
    setModalUrl('');
    setModalText('');
  };

  const toolbar = [
    { icon: <Bold size={16} />, label: 'Bold', action: () => insertText('**', '**') },
    { icon: <Italic size={16} />, label: 'Italic', action: () => insertText('*', '*') },
    { icon: <UnderlineIcon size={16} />, label: 'Underline', action: () => insertText('<u>', '</u>') },
    { icon: <Strikethrough size={16} />, label: 'Strikethrough', action: () => insertText('~~', '~~') },
    { icon: <Heading size={16} />, label: 'Heading', action: () => insertText('## ') },
    { icon: <Quote size={16} />, label: 'Quote', action: () => insertText('> ') },
    { icon: <List size={16} />, label: 'List', action: () => insertText('- ') },
    { icon: <LinkIcon size={16} />, label: 'Link', action: () => setModalType('link') },
    { icon: <Video size={16} />, label: 'Video', action: () => setModalType('video') },
  ];

  return (
    <div className="max-w-6xl mx-auto p-6 lg:p-10">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button size="sm" onClick={() => onNavigate('dashboard')}>← Dashboard</Button>
          {lastSaved && (
            <span className="font-mono text-[9px] text-muted uppercase tracking-widest animate-pulse">
              ● {lastSaved}
            </span>
          )}
        </div>
        <div className="flex gap-3">
          <Button
            variant={splitView ? 'primary' : 'ghost'}
            onClick={() => setSplitView(!splitView)}
            className="hidden lg:flex gap-2 items-center"
          >
            <Columns size={16} />
            {splitView ? 'Close Split' : 'Split View'}
          </Button>
          <Button variant="ghost" onClick={() => setShowPreview(true)}>Preview</Button>
          <Button variant="primary" onClick={handlePublish}>Publish</Button>
        </div>
      </div>

      <div className={cn(
        "grid gap-8 items-start",
        splitView ? "lg:grid-cols-[1fr_1fr]" : "lg:grid-cols-[1fr_300px]"
      )}>
        <Card className="p-8">
          <div className="flex gap-1 mb-6 pb-4 border-b border-border overflow-x-auto">
            {toolbar.map((tool, i) => (
              <button
                key={i}
                onClick={tool.action}
                title={tool.label}
                className="w-9 h-9 flex items-center justify-center rounded border border-border text-muted hover:border-accent hover:text-accent hover:bg-accent/5 transition-all"
              >
                {tool.icon}
              </button>
            ))}
          </div>

          {!splitView && (
            <div className="mb-6">
              <ImageUpload
                image={image}
                uploading={uploading}
                onUpload={handleUpload}
                onRemove={() => setImage(null)}
              />
            </div>
          )}

          <input
            className="w-full bg-transparent border-none outline-none font-serif text-3xl font-bold text-white mb-6 placeholder:text-muted"
            placeholder="Your article title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            ref={textareaRef}
            className={cn(
              "w-full bg-transparent border-none outline-none text-text leading-relaxed resize-none placeholder:text-border font-sans text-lg",
              splitView ? "min-h-[600px]" : "min-h-[400px]"
            )}
            placeholder="Start writing your story. Be bold, be specific, be worth reading..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </Card>

        {splitView ? (
          <Card className="p-8 h-full min-h-[600px] overflow-y-auto sticky top-20 bg-dark/50 backdrop-blur-sm border-accent/20">
            <div className="font-mono text-[10px] tracking-[0.3em] text-accent uppercase mb-8 flex justify-between items-center">
              <span>Live Preview</span>
              <div className={cn("font-bold", calculateReadabilityScore(body).color)}>
                {calculateReadabilityScore(body).score}% Clarity
              </div>
            </div>
            <MarkdownRenderer content={body || '*Your live preview will appear here...*'} />
          </Card>
        ) : (
          <div className="space-y-6 sticky top-20">
            <Card>
              <h4 className="font-display text-sm tracking-widest text-white mb-4 uppercase">Settings</h4>
              <div className="space-y-4">
                <div>
                  <label className="block font-mono text-[10px] tracking-widest text-muted uppercase mb-2">Topic Category</label>
                  <select
                    className="w-full bg-dark border border-border rounded-lg p-3 text-sm text-white outline-none focus:border-accent"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  >
                    <option>Business</option>
                    <option>Education</option>
                    <option>Employment</option>
                    <option>Public Concerns</option>
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] tracking-widest text-muted uppercase mb-2">Access Type</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setAccess('free')}
                      className={cn('flex-1 py-2 rounded border font-mono text-[9px] tracking-widest transition-all', access === 'free' ? 'border-green-500 text-green-500 bg-green-500/5' : 'border-border text-muted')}
                    >
                      FREE
                    </button>
                    <button
                      onClick={() => setAccess('paid')}
                      className={cn('flex-1 py-2 rounded border font-mono text-[9px] tracking-widest transition-all', access === 'paid' ? 'border-amber-500 text-amber-500 bg-amber-500/5' : 'border-border text-muted')}
                    >
                      WITH PAY
                    </button>
                  </div>
                </div>
                {access === 'paid' && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                    <label className="block font-mono text-[10px] tracking-widest text-muted uppercase mb-2">Reader Price (USD)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-500 font-mono">$</span>
                      <input
                        type="number"
                        step="0.25"
                        className="w-full bg-dark border border-border rounded-lg p-3 pl-8 text-sm text-white outline-none focus:border-accent"
                        placeholder="1.50"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                      />
                    </div>
                  </motion.div>
                )}
              </div>
            </Card>

            <Card>
              <h4 className="font-display text-sm tracking-widest text-white mb-4 uppercase">Media Status</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span className="text-muted">Cover Image</span>
                  <span className={cn(image ? 'text-green-500' : 'text-amber-500')}>
                    {image ? '✓ ATTACHED' : '○ MISSING'}
                  </span>
                </div>
                {image && (
                  <div className="aspect-video rounded border border-border overflow-hidden bg-dark">
                    <img src={image} alt="Thumbnail" className="w-full h-full object-cover opacity-50" />
                  </div>
                )}
                <p className="text-[9px] text-muted italic leading-relaxed">
                  Articles with cover images receive 40% more engagement on the EYE feed.
                </p>
              </div>
            </Card>

            <Button variant="primary" className="w-full" onClick={handlePublish}>Post Article</Button>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl overflow-y-auto p-6 md:p-10"
          >
            <div className="max-w-3xl mx-auto relative">
              <button
                onClick={() => setShowPreview(false)}
                className="fixed top-6 right-6 md:top-10 md:right-10 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all z-[110]"
              >
                <AlertCircle size={20} className="rotate-45" />
              </button>

              <div className="mb-10">
                <div className="flex justify-between items-start mb-4">
                  <div className="font-mono text-[10px] tracking-[0.3em] text-muted uppercase">{topic} · Preview Mode</div>
                  <div className="flex items-center gap-4 bg-card border border-border px-3 py-1.5 rounded-lg opacity-50">
                    <div className="flex items-center gap-1.5 text-muted">
                      <ThumbsUp size={14} />
                      <span className="font-mono text-[10px]">0</span>
                    </div>
                    <div className="w-px h-3 bg-border" />
                    <div className="flex items-center gap-1.5 text-muted">
                      <ThumbsDown size={14} />
                      <span className="font-mono text-[10px]">0</span>
                    </div>
                    <div className="w-px h-3 bg-border" />
                    <div className="font-mono text-[10px] text-accent font-bold">100%</div>
                  </div>
                </div>
                <h1 className="font-serif text-4xl md:text-5xl text-white leading-tight mb-6">{title || 'Untitled Article'}</h1>
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-10 h-10 rounded-full bg-border flex items-center justify-center text-sm font-bold text-accent">{user.avatar}</div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-text">{user.name} <span className="text-muted font-normal">· Paid Contributor</span></div>
                    <div className="text-[11px] text-muted">Just now · 1 min read</div>
                  </div>
                  <div className="text-right">
                    <div className={cn("text-[10px] font-mono font-bold uppercase tracking-widest", calculateReadabilityScore(body).color)}>
                      {calculateReadabilityScore(body).score}% Readability
                    </div>
                    <div className="text-[9px] text-muted uppercase tracking-tighter">{calculateReadabilityScore(body).label}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Badge variant={access === 'paid' ? 'paid' : 'free'}>
                    {access === 'paid' ? `PAID · $${price}` : 'FREE'}
                  </Badge>
                  <Badge>{topic}</Badge>
                </div>
              </div>

              {image && (
                <div className="mb-10 rounded-xl overflow-hidden border border-border">
                  <img src={image} alt="Cover" className="w-full h-auto" referrerPolicy="no-referrer" />
                </div>
              )}

              <div className="prose prose-invert max-w-none text-text leading-relaxed text-lg whitespace-pre-wrap">
                <MarkdownRenderer content={body || 'Start writing to see your content here...'} />
              </div>

              <div className="mt-20 pt-10 border-t border-border opacity-50 pointer-events-none">
                <h3 className="font-display text-lg tracking-widest text-white mb-8 uppercase">Comments</h3>
                <p className="text-sm text-muted italic">Comments will appear here once published.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Link/Video Modal */}
      <AnimatePresence>
        {modalType && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <Card className="w-full max-w-md p-8">
              <h3 className="font-display text-xl tracking-widest text-white mb-6 uppercase">
                {modalType === 'link' ? 'Insert Link' : 'Embed YouTube Video'}
              </h3>
              <div className="space-y-4">
                {modalType === 'link' && (
                  <div>
                    <label className="block font-mono text-[10px] tracking-widest text-muted uppercase mb-2">Link Text</label>
                    <input
                      className="w-full bg-dark border border-border rounded-lg p-3 text-sm text-white outline-none focus:border-accent"
                      placeholder="e.g. Read more"
                      value={modalText}
                      onChange={(e) => setModalText(e.target.value)}
                    />
                  </div>
                )}
                <div>
                  <label className="block font-mono text-[10px] tracking-widest text-muted uppercase mb-2">URL</label>
                  <input
                    className="w-full bg-dark border border-border rounded-lg p-3 text-sm text-white outline-none focus:border-accent"
                    placeholder={modalType === 'link' ? "https://example.com" : "https://youtube.com/watch?v=..."}
                    value={modalUrl}
                    onChange={(e) => setModalUrl(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <Button className="flex-1" onClick={() => setModalType(null)}>Cancel</Button>
                  <Button variant="primary" className="flex-1" onClick={handleModalSubmit}>Insert</Button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ReaderScreen = ({ user, onNavigate }: { user: UserType, onNavigate: (s: string) => void }) => {
  const [unlocked, setUnlocked] = useState(false);
  const [rating, setRating] = useState<'up' | 'down' | null>(null);
  const article = MOCK_ARTICLES[0];

  const [likes, setLikes] = useState(article.likes);
  const [dislikes, setDislikes] = useState(article.dislikes);

  const [comments, setComments] = useState<Comment[]>([
    { id: 'c1', articleId: article.id, authorName: 'Maria Reyes', text: 'This aligns perfectly with what the British Council has been pushing for. Great synthesis.', date: new Date(Date.now() - 7200000).toISOString() },
    { id: 'c2', articleId: article.id, authorName: 'Pedro Lim', text: 'The ASEAN competitiveness angle is the key issue here. We need more research output.', date: new Date(Date.now() - 18000000).toISOString() }
  ]);
  const [newCommentName, setNewCommentName] = useState(user.name);
  const [newCommentText, setNewCommentText] = useState('');

  const handleRate = (type: 'up' | 'down') => {
    if (rating === type) {
      setRating(null);
      if (type === 'up') setLikes(l => l - 1);
      else setDislikes(d => d - 1);
    } else {
      if (rating === 'up') setLikes(l => l - 1);
      if (rating === 'down') setDislikes(d => d - 1);

      setRating(type);
      if (type === 'up') setLikes(l => l + 1);
      else setDislikes(d => d + 1);
    }
  };

  const handlePostComment = () => {
    if (!newCommentText.trim() || !newCommentName.trim()) return;

    const comment: Comment = {
      id: Date.now().toString(),
      articleId: article.id,
      authorName: newCommentName,
      text: newCommentText,
      date: new Date().toISOString()
    };

    setComments([...comments, comment]); // Chronological order (append to end)
    setNewCommentText('');
  };

  const [summary, setSummary] = useState<string | null>(null);
  const [summarizing, setSummarizing] = useState(false);

  const handleSummarize = async () => {
    if (!article.body) return;
    setSummarizing(true);
    try {
      const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY || "");
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Please provide a concise, engaging summary of the following article for the EYE platform readers. Highlight the key takeaways and local impact if applicable. Article Body: ${article.body}`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      setSummary(response.text());
    } catch (error) {
      console.error("AI Summarization failed:", error);
      alert("AI Summarization failed. Please check your API key.");
    } finally {
      setSummarizing(false);
    }
  };

  const totalVotes = likes + dislikes;
  const approvalRate = totalVotes > 0 ? Math.round((likes / totalVotes) * 100) : 0;
  const readability = calculateReadabilityScore(article.body);

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 lg:py-20">
      <div className="mb-10">
        <div className="flex justify-between items-start mb-4">
          <div className="font-mono text-[10px] tracking-[0.3em] text-muted uppercase">{article.topic} · Philippine Higher Ed</div>
          <div className="flex items-center gap-4 bg-card border border-border px-3 py-1.5 rounded-lg">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleRate('up')}
                className={cn('transition-colors hover:text-green-400', rating === 'up' ? 'text-green-400' : 'text-muted')}
              >
                <ThumbsUp size={14} fill={rating === 'up' ? 'currentColor' : 'none'} />
              </button>
              <span className="font-mono text-[10px] text-text">{likes}</span>
            </div>
            <div className="w-px h-3 bg-border" />
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleRate('down')}
                className={cn('transition-colors hover:text-red-400', rating === 'down' ? 'text-red-400' : 'text-muted')}
              >
                <ThumbsDown size={14} fill={rating === 'down' ? 'currentColor' : 'none'} />
              </button>
              <span className="font-mono text-[10px] text-text">{dislikes}</span>
            </div>
            <div className="w-px h-3 bg-border" />
            <div className="font-mono text-[10px] text-accent font-bold">{approvalRate}%</div>
          </div>
        </div>
        <h1 className="font-serif text-4xl md:text-5xl text-white leading-tight mb-6">{article.title}</h1>
        <div className="flex items-center gap-4 mb-6">
          <div className="w-10 h-10 rounded-full bg-border flex items-center justify-center text-sm font-bold text-accent">JD</div>
          <div className="flex-1">
            <div className="text-sm font-medium text-text">{article.authorName} <span className="text-muted font-normal">· Paid Contributor</span></div>
            <div className="text-[11px] text-muted">{article.date} · 6 min read</div>
          </div>
          <div className="text-right border-l border-border pl-4">
            <div className={cn("text-[11px] font-mono font-bold uppercase tracking-widest", readability.color)}>
              {readability.score}% Clarity
            </div>
            <div className="text-[9px] text-muted uppercase tracking-tighter">{readability.label}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Badge variant="paid">PAID · ${article.price}</Badge>
          <Badge>EDCOM II</Badge>
          <Badge>Philippines</Badge>
        </div>
      </div>

      <div className="prose prose-invert max-w-none text-text leading-relaxed text-lg">
        {!unlocked ? (
          <div className="relative mt-12">
            <div className="blur-sm select-none pointer-events-none space-y-6">
              <p>We commend the EDCOM II Year 2 report for its comprehensive analysis and recommendations, which affirm the momentum of our work in higher education and science. The report highlights the increasing collaborations between foreign institutions and the Philippines, aligning with our shared goal of strengthening the country's higher education and research ecosystem.</p>
              <p>We strongly resonate with EDCOM II's recommendation for a comprehensive strategic plan to advance transnational education (TNE) and internationalisation while safeguarding educational standards.</p>
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/80 to-black flex flex-col items-center justify-end p-8 text-center">
              <h3 className="font-display text-2xl tracking-widest text-white mb-2 uppercase">This is a paid article</h3>
              <p className="text-sm text-muted mb-6 max-w-md">Unlock full access. 70% of your payment goes directly to the contributor.</p>
              <div className="font-mono text-3xl text-amber-500 mb-6 drop-shadow-[0_0_10px_rgba(255,184,0,0.3)]">${article.price?.toFixed(2)}</div>
              <Button variant="paypal" className="w-full max-w-sm mb-4" onClick={() => setUnlocked(true)}>
                Unlock with PayPal — ${article.price?.toFixed(2)}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('pricing')}>Subscribe for unlimited access</Button>
            </div>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6">
            <div className="mb-8">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSummarize}
                disabled={summarizing}
                className="mb-4"
              >
                {summarizing ? "Analysing with AI..." : "✨ Summarize with EYE AI"}
              </Button>

              <AnimatePresence>
                {summary && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-accent/5 border border-accent/20 rounded-xl p-5 mb-8"
                  >
                    <div className="font-mono text-[10px] tracking-widest text-accent uppercase mb-3">AI Intelligence Summary</div>
                    <div className="text-sm text-text italic leading-relaxed">
                      {summary}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <MarkdownRenderer content={article.body} />
          </motion.div>
        )}
      </div>

      <div className="mt-20 pt-10 border-t border-border">
        <h3 className="font-display text-lg tracking-widest text-white mb-8 uppercase">Comments</h3>
        <Card className="mb-10 p-6">
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <label className="block font-mono text-[9px] tracking-widest text-muted uppercase mb-1">Your Name</label>
                <input
                  className="w-full bg-dark border border-border rounded-lg p-2 text-sm text-white outline-none focus:border-accent"
                  value={newCommentName}
                  onChange={(e) => setNewCommentName(e.target.value)}
                  placeholder="Enter your name"
                />
              </div>
            </div>
            <div>
              <label className="block font-mono text-[9px] tracking-widest text-muted uppercase mb-1">Comment</label>
              <textarea
                className="w-full bg-dark border border-border rounded-lg p-3 text-sm text-white outline-none focus:border-accent min-h-[80px] resize-none"
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Add a comment..."
              />
            </div>
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={handlePostComment}>Post Comment</Button>
            </div>
          </div>
        </Card>

        <div className="space-y-8">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-border flex items-center justify-center text-xs font-bold text-accent">
                {c.authorName.charAt(0)}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <div className="text-sm font-medium text-white">{c.authorName}</div>
                  <div className="text-[10px] text-muted font-mono uppercase">{formatRelativeTime(c.date)}</div>
                </div>
                <p className="text-sm text-text leading-relaxed">{c.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ProfileScreen = ({ user, onUpdateUser, onNavigate }: { user: UserType, onUpdateUser: (u: UserType) => void, onNavigate: (s: string) => void }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user.name,
    profession: user.profession || '',
    bio: user.bio || ''
  });

  const userArticles = MOCK_ARTICLES.filter(a => a.authorId === user.id);

  const handleSave = () => {
    onUpdateUser({
      ...user,
      name: formData.name,
      profession: formData.profession,
      bio: formData.bio
    });
    setIsEditing(false);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 lg:p-10">
      <div className="flex flex-col md:flex-row gap-8 items-start mb-12">
        <div className="w-32 h-32 rounded-full bg-border border-2 border-accent flex items-center justify-center text-4xl font-bold text-accent shadow-[0_0_30px_rgba(232,213,176,0.1)] shrink-0">
          {user.avatar}
        </div>
        <div className="flex-1 w-full">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div className="flex-1">
              {isEditing ? (
                <div className="space-y-3">
                  <input
                    className="w-full bg-dark border border-border rounded-lg p-2 text-2xl font-display tracking-widest text-white outline-none focus:border-accent uppercase"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Full Name"
                  />
                  <input
                    className="w-full bg-dark border border-border rounded-lg p-2 text-xs font-mono tracking-[0.2em] text-accent outline-none focus:border-accent uppercase"
                    value={formData.profession}
                    onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                    placeholder="Profession"
                  />
                </div>
              ) : (
                <>
                  <h2 className="font-display text-4xl tracking-widest text-white uppercase mb-1">{user.name}</h2>
                  <p className="font-mono text-xs tracking-[0.2em] text-accent uppercase">{user.profession}</p>
                </>
              )}
            </div>
            <div className="flex gap-2">
              {isEditing ? (
                <>
                  <Button size="sm" onClick={() => setIsEditing(false)}>Cancel</Button>
                  <Button variant="primary" size="sm" onClick={handleSave}>Save Profile</Button>
                </>
              ) : (
                <>
                  <Button size="sm" onClick={() => setIsEditing(true)}>Edit Profile</Button>
                  <Button variant="primary" size="sm" onClick={() => onNavigate('compose')}>+ New Article</Button>
                </>
              )}
            </div>
          </div>

          {isEditing ? (
            <textarea
              className="w-full bg-dark border border-border rounded-lg p-3 text-sm text-muted leading-relaxed outline-none focus:border-accent min-h-[100px] resize-none"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Tell us about yourself..."
            />
          ) : (
            <p className="text-muted text-sm max-w-2xl leading-relaxed">
              {user.bio}
            </p>
          )}

          <div className="flex gap-6 mt-6">
            <div className="text-center">
              <div className="font-display text-2xl text-white">10</div>
              <div className="font-mono text-[9px] text-muted uppercase tracking-widest">Followers</div>
            </div>
            <div className="text-center">
              <div className="font-display text-2xl text-white">{userArticles.length}</div>
              <div className="font-mono text-[9px] text-muted uppercase tracking-widest">Articles</div>
            </div>
            <div className="text-center">
              <div className="font-display text-2xl text-white">872</div>
              <div className="font-mono text-[9px] text-muted uppercase tracking-widest">Total Reads</div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-8">
        <span className="font-mono text-[10px] tracking-[0.3em] text-muted uppercase whitespace-nowrap">Published Articles</span>
        <div className="h-px w-full bg-border" />
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {userArticles.map(article => (
          <Card key={article.id} hoverable onClick={() => onNavigate('reader')} className="flex flex-col h-full">
            <div className="aspect-video rounded-lg bg-dark mb-4 overflow-hidden">
              <img src={article.image} alt={article.title} className="w-full h-full object-cover opacity-80 hover:opacity-100 transition-opacity" referrerPolicy="no-referrer" />
            </div>
            <div className="flex-1">
              <div className="flex gap-2 mb-3">
                <Badge variant={article.accessType === 'paid' ? 'paid' : 'free'}>
                  {article.accessType === 'paid' ? `PAID • $${article.price}` : 'FREE'}
                </Badge>
                <Badge>{article.topic}</Badge>
              </div>
              <h3 className="text-white font-medium mb-2 line-clamp-2">{article.title}</h3>
              <p className="text-xs text-muted line-clamp-3 mb-4">{article.body}</p>
            </div>
            <div className="flex items-center justify-between mt-auto pt-4 border-t border-border">
              <span className="text-[10px] text-muted font-mono uppercase">{article.date}</span>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-muted">
                  <ThumbsUp size={10} />
                  <span className="text-[10px] font-mono">{article.likes}</span>
                </div>
                <div className="flex items-center gap-1 text-muted">
                  <Eye size={12} />
                  <span className="text-[10px] font-mono">{article.reads}</span>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [screen, setScreen] = useState('landing');
  const [user, setUser] = useState<UserType>(MOCK_USER);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

  const navigate = (s: string, data: any = null) => {
    if (s === 'compose' && data) {
      setEditingArticle(data);
    } else if (s !== 'compose') {
      setEditingArticle(null);
    }
    setScreen(s);
    window.scrollTo(0, 0);
  };

  const initialOptions = {
    clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || "test",
    currency: "USD",
    intent: "subscription",
    vault: true,
  };

  return (
    <PayPalScriptProvider options={initialOptions}>
      <div className="min-h-screen flex flex-col font-sans">
        {/* Navigation */}
        <nav className="sticky top-0 z-50 bg-black/95 backdrop-blur-md border-b border-border h-14 px-6 flex items-center justify-between">
          <div className="font-display text-2xl tracking-[0.2em] text-white cursor-pointer hover:text-accent transition-colors" onClick={() => navigate('landing')}>
            EYE
          </div>

          <div className="flex items-center gap-2">
            {screen === 'landing' || screen.startsWith('auth') ? (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate('pricing')}>Pricing</Button>
                <Button variant="ghost" size="sm" onClick={() => navigate('auth-signin')}>Sign In</Button>
                <Button variant="primary" size="sm" onClick={() => navigate('auth-signup')}>Get Started</Button>
              </>
            ) : (
              <div className="flex items-center gap-4">
                <div className="hidden md:flex flex-col items-end">
                  <span className="text-[9px] font-mono tracking-widest text-muted uppercase">Contributor</span>
                  <span className="text-xs font-medium text-text">{user.name}</span>
                </div>
                <div
                  className="w-8 h-8 rounded-full bg-border border border-border flex items-center justify-center text-xs text-accent cursor-pointer hover:border-accent transition-all"
                  onClick={() => navigate('profile')}
                >
                  {user.avatar}
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Screen Content */}
        <div className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={screen}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              {screen === 'landing' && <LandingScreen onNavigate={navigate} />}
              {screen === 'dashboard' && <DashboardScreen onNavigate={navigate} />}
              {screen === 'compose' && <ComposeScreen user={user} onNavigate={navigate} editingArticle={editingArticle} />}
              {screen === 'reader' && <ReaderScreen user={user} onNavigate={navigate} />}
              {screen === 'pricing' && <PricingScreen onNavigate={navigate} />}
              {screen === 'profile' && <ProfileScreen user={user} onUpdateUser={setUser} onNavigate={navigate} />}
              {screen.startsWith('auth') && (
                <div className="min-h-[calc(100vh-56px)] flex items-center justify-center p-6 bg-[radial-gradient(ellipse_50%_60%_at_50%_0%,rgba(232,213,176,0.04)_0%,transparent_60%)]">
                  <Card className="w-full max-w-md p-10">
                    <div className="text-center mb-8">
                      <h2 className="font-display text-4xl tracking-[0.2em] text-white mb-2">EYE</h2>
                      <p className="text-xs text-muted italic">Join the Philippine knowledge exchange.</p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block font-mono text-[10px] tracking-widest text-muted uppercase mb-2">Email</label>
                        <input type="email" className="w-full bg-dark border border-border rounded-lg p-3 text-sm text-white outline-none focus:border-accent" placeholder="you@example.com" />
                      </div>
                      <div>
                        <label className="block font-mono text-[10px] tracking-widest text-muted uppercase mb-2">Password</label>
                        <input type="password" className="w-full bg-dark border border-border rounded-lg p-3 text-sm text-white outline-none focus:border-accent" placeholder="••••••••" />
                      </div>
                      <Button variant="primary" className="w-full" onClick={() => navigate('dashboard')}>
                        {screen === 'auth-signin' ? 'Sign In' : 'Create Account'}
                      </Button>
                      <Button variant="paypal" className="w-full">Continue with PayPal</Button>
                    </div>

                    <div className="mt-8 text-center text-xs text-muted">
                      {screen === 'auth-signin' ? (
                        <>Don't have an account? <span className="text-accent cursor-pointer" onClick={() => navigate('auth-signup')}>Sign up</span></>
                      ) : (
                        <>Already have an account? <span className="text-accent cursor-pointer" onClick={() => navigate('auth-signin')}>Sign in</span></>
                      )}
                    </div>
                  </Card>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <footer className="bg-dark border-t border-border py-12 px-6">
          <div className="max-w-6xl mx-auto grid md:grid-cols-4 gap-10">
            <div className="col-span-2">
              <div className="font-display text-2xl tracking-[0.2em] text-white mb-4">EYE</div>
              <p className="text-sm text-muted max-w-sm leading-relaxed">
                Empowering Filipino contributors to monetize their knowledge while providing readers with high-impact insights that matter.
              </p>
            </div>
            <div>
              <h4 className="font-mono text-[10px] tracking-widest text-white uppercase mb-4">Platform</h4>
              <ul className="space-y-2 text-sm text-muted">
                <li className="hover:text-accent cursor-pointer">Browse Feed</li>
                <li className="hover:text-accent cursor-pointer">Pricing</li>
                <li className="hover:text-accent cursor-pointer">About Us</li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[10px] tracking-widest text-white uppercase mb-4">Support</h4>
              <ul className="space-y-2 text-sm text-muted">
                <li className="hover:text-accent cursor-pointer">Help Center</li>
                <li className="hover:text-accent cursor-pointer">Terms of Service</li>
                <li className="hover:text-accent cursor-pointer">Privacy Policy</li>
              </ul>
            </div>
          </div>
          <div className="max-w-6xl mx-auto mt-12 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-[10px] font-mono tracking-widest text-muted uppercase">© 2026 EYE PHILIPPINES. ALL RIGHTS RESERVED.</div>
            <div className="flex gap-6">
              <Share2 size={16} className="text-muted hover:text-accent cursor-pointer" />
              <TrendingUp size={16} className="text-muted hover:text-accent cursor-pointer" />
            </div>
          </div>
        </footer>
      </div>
    </PayPalScriptProvider>
  );
}

const PricingScreen = ({ onNavigate }: { onNavigate: (s: string) => void }) => (
  <div className="py-20 px-6">
    <div className="text-center mb-16">
      <h2 className="font-display text-5xl md:text-7xl tracking-widest text-white mb-4 uppercase">Contributor Plans</h2>
      <p className="text-muted max-w-lg mx-auto">Choose the plan that matches your ambition. Upgrade anytime. All plans include the live earnings pump.</p>
    </div>

    <div className="max-w-6xl mx-auto grid md:grid-cols-4 gap-6">
      {[
        { name: 'Subscriber', price: '0', planId: 'P-0J7761238X983134WNGRAP3A', features: ['Access all FREE articles', 'Unlock paid articles (per pay)', 'Post comments'], btn: 'Get Started Free' },
        { name: 'Basic', price: '4.95', planId: 'P-1UD67761K8989420CNGRA3MQ', features: ['Post 5 paid articles/day', 'Access 5 paid articles/month', 'Live earnings pump'], btn: 'Choose Basic' },
        { name: 'Author', price: '12.95', planId: 'P-8FD99591D17617204NGRBAYI', features: ['Post 10 paid articles/day', 'Access 5 paid articles/month', 'Priority feed placement'], btn: 'Choose Author', featured: true },
        { name: 'Pro', price: '25', planId: 'P-8T818138MV990141NNGRA5IY', features: ['Post 50 paid articles/day', 'Unlimited free access', 'Early access to features'], btn: 'Choose Pro' }
      ].map((p, i) => (
        <Card key={i} className={cn('relative flex flex-col', p.featured && 'border-accent bg-accent/5')}>
          {p.featured && <div className="absolute -top-px right-0 bg-accent text-black font-mono text-[8px] px-3 py-1 rounded-bl-lg font-bold">POPULAR</div>}
          <div className="font-mono text-[10px] tracking-widest text-muted uppercase mb-4">{p.name}</div>
          <div className="font-display text-5xl text-white mb-6">
            <span className="text-xl align-top mr-1">$</span>{p.price}
            <span className="text-xs font-mono text-muted lowercase ml-2">/mo</span>
          </div>
          <ul className="flex-1 space-y-3 mb-8">
            {p.features.map((f, j) => (
              <li key={j} className="text-xs text-text flex items-start gap-2">
                <CheckCircle2 size={12} className="text-green-500 mt-0.5 shrink-0" /> {f}
              </li>
            ))}
          </ul>

          {p.price === '0' ? (
            <Button variant="outline" className="w-full" onClick={() => onNavigate('auth-signup')}>{p.btn}</Button>
          ) : (
            <div className="mt-auto">
              <PayPalButtons
                style={{ layout: 'vertical', label: 'subscribe', shape: 'rect' }}
                createSubscription={(data, actions) => {
                  return actions.subscription.create({
                    plan_id: p.planId
                  });
                }}
                onApprove={async (data, actions) => {
                  alert(`Success! Your subscription ID is ${data.subscriptionID}`);
                  onNavigate('dashboard');
                }}
              />
            </div>
          )}
        </Card>
      ))}
    </div>
  </div>
);
