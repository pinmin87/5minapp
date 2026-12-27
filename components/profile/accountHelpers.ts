// components/profile/accountHelpers.ts
// Shared constants, mock data, formatters, storage store & hooks for AccountHubScreen
// Safe for Web, iOS, and Android.

import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

export type AccountHubRouteMode = 'profile' | 'workspace';

export const BUYER_WORKSPACE_VIEWS = new Set(['all_jobs', 'invite_sellers']);
export const SELLER_WORKSPACE_VIEWS = new Set([
  'seller_job_board',
  'seller_services',
  'seller_earnings',
]);

export const WORKSPACE_VIEWS = new Set([
  'all_jobs',
  'invite_sellers',
  'seller_job_board',
  'seller_services',
  'seller_earnings',
]);

export const PROFILE_VIEWS = new Set([
  'buyer_profile',
  'billing_payments',
  'account_settings',
  'personal_info',
  'account_security',
  'notifications',
]);

export const isViewAllowedForDesktop = (
  routeMode: AccountHubRouteMode,
  role: 'buyer' | 'seller',
  view: string
): boolean => {
  if (!view || view === 'menu') return true;
  if (routeMode === 'workspace') {
    if (role === 'buyer') return BUYER_WORKSPACE_VIEWS.has(view);
    return SELLER_WORKSPACE_VIEWS.has(view);
  }
  if (!PROFILE_VIEWS.has(view)) return false;
  if (role === 'seller' && view === 'buyer_profile') return false;
  return true;
};

export const SERVICE_STATUS_TABS = [
  'ACTIVE',
  'PENDING APPROVAL',
  'REQUIRES MODIFICATION',
  'DRAFT',
  'DENIED',
  'PAUSED',
];

export const BILLING_TABS = [
  'Billing history',
  'Billing info',
  'Balances',
  'Payment methods',
  'Ongoing payments',
];

export const STANDARD_COUNTRIES = ['Malaysia', 'Singapore'];

export const STANDARD_LANGUAGES = [
  'English',
  'Mandarin',
  'Malay',
  'Tamil',
  'Hindi',
  'Indonesian',
  'Japanese',
  'Korean',
  'Thai',
  'Vietnamese',
];

export const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const PROFILE_CACHE_KEY = '5min_provider_profile_cache_v5';
export const ADS_CACHE_KEY = '5min_cache_active_ads_v1';

export const MOCK_INVOICES = [
  {
    id: 'FI23216392526',
    date: '13/03/2026',
    type: 'Invoice',
    service: 'Air Conditioning - Chemical Cleaning',
    order: 'FO21282E4F786',
    currency: 'MYR',
    total: '280.00',
  },
  {
    id: 'FI20716225006',
    date: '10/03/2026',
    type: 'Invoice',
    service: 'Logo & Brand Identity Design',
    order: 'FO5DDE230FC1',
    currency: 'MYR',
    total: '450.00',
  },
];

export const MOCK_ALL_JOBS_TESTING = [
  {
    id: 'job-001',
    title: 'Home Aircond Chemical Cleaning (3 Units)',
    category: 'Home Services & Cleaning',
    location: 'Johor Bahru, Johor',
    status: 'open',
    offersCount: 2,
    jobType: 'One-time',
    budgetPrefs: { type: 'Fixed price', fixed: '360', date: '18 Dec 2026' },
    created_at: '2026-12-01T12:00:00Z',
  },
  {
    id: 'job-002',
    title: '3-Ton Lorry House Moving Service',
    category: 'Moving & Logistics',
    location: 'Skudai, Johor',
    status: 'open',
    offersCount: 0,
    jobType: 'One-time',
    budgetPrefs: { type: 'Fixed price', fixed: '650', date: '25 Dec 2026' },
    created_at: '2026-12-02T12:00:00Z',
  },
  {
    id: 'job-003',
    title: 'Ongoing Social Media Management (TikTok & IG)',
    category: 'Design, Marketing & Creative',
    location: 'Remote / Malaysia',
    status: 'open',
    offersCount: 1,
    jobType: 'Ongoing',
    budgetPrefs: { type: 'Hourly rate', hourlyFrom: '25', hourlyTo: '50', date: 'Flexible' },
    created_at: '2026-12-03T12:00:00Z',
  },
];

export const MOCK_SELLERS = [
  {
    id: '1',
    logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&w=100&q=80',
    name: 'MASTER COOL AIRCOND',
    level: 'Level 2',
    rating: '4.9',
    reviews: '325',
    type: 'Pro Team',
    est: '2019',
    location: 'Johor Bahru, Malaysia',
    team: [
      {
        name: 'Tan K.W.',
        role: 'Lead Technician',
        avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&w=50&q=80',
      },
    ],
    tags: ['Chemical Cleaning', 'Aircond Repair', 'Gas Refill', '+5'],
    portfolio: ['https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=300&q=80'],
    price: 'From MYR 120/unit',
    responsive: true,
  },
  {
    id: '2',
    logo: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=100&q=80',
    name: 'JDI DIGITAL STUDIO',
    vetted: true,
    rating: '4.8',
    reviews: '187',
    type: 'Agency',
    est: '2017',
    location: 'Kuala Lumpur, Malaysia',
    team: [
      {
        name: 'Jigar',
        role: 'Founder',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=50&q=80',
      },
    ],
    tags: ['Offers hourly rates', 'Website Development', 'Logo Design', '+12'],
    portfolio: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=300&q=80'],
    price: 'From MYR 680/project',
    responsive: true,
  },
];

export const validatePassword = (pw: string) =>
  pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw);

export const formatDate = (ds: string) => {
  if (!ds) return '';
  const d = new Date(ds);
  return `${d.toLocaleDateString('en-GB')} ${d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
};

export const formatShortDate = (ds: string) => {
  if (!ds) return '';
  const d = new Date(ds);
  if (Number.isNaN(d.getTime())) return ds;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatMemberSince = (ds?: string) => {
  if (!ds) return '2026';
  const d = new Date(ds);
  if (Number.isNaN(d.getTime())) return '2026';
  return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
};

export const formatJobBudget = (job: any) => {
  if (job?.budgetPrefs?.type === 'Fixed price') {
    return `Up to MYR ${job?.budgetPrefs?.fixed || 0}`;
  }
  return `MYR ${job?.budgetPrefs?.hourlyFrom || 0} – ${job?.budgetPrefs?.hourlyTo || 0}/hr`;
};

export const parseJsonArray = (val: any) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
};

// Center-crop & compress avatar to 480x480 JPEG on Web to keep uploads fast and crisp
export const optimizeAvatarAsset = async (
  asset: ImagePicker.ImagePickerAsset,
  size = 480
): Promise<Blob> => {
  if (Platform.OS === 'web') {
    const webFile = (asset as any).file as File | undefined;
    let objectUrl: string | null = null;
    try {
      const srcUri = webFile ? (objectUrl = URL.createObjectURL(webFile)) : asset.uri;
      const jpegBlob: Blob | null = await new Promise((resolve) => {
        const img = new (window as any).Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            const minSide = Math.min(img.width || size, img.height || size);
            const sx = Math.max(0, Math.floor(((img.width || size) - minSide) / 2));
            const sy = Math.max(0, Math.floor(((img.height || size) - minSide) / 2));
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.8);
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = srcUri;
      });
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (jpegBlob && jpegBlob.size > 0) return jpegBlob;
      if (webFile && webFile.size > 0) return webFile;
    } catch {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (webFile && webFile.size > 0) return webFile;
    }
  }
  const fallbackRes = await fetch(asset.uri);
  return await fallbackRes.blob();
};

export const generateCalendarGrid = (calDate: Date) => {
  const y = calDate.getFullYear();
  const m = calDate.getMonth();
  const daysInM = new Date(y, m + 1, 0).getDate();
  const firstDay = new Date(y, m, 1).getDay();
  const startOff = firstDay === 0 ? 6 : firstDay - 1;
  const days = [];
  for (let i = 0; i < startOff; i++) days.push({ day: '', current: false });
  for (let i = 1; i <= daysInM; i++) {
    days.push({
      day: i,
      current: true,
      dateStr: `${i.toString().padStart(2, '0')}/${(m + 1).toString().padStart(2, '0')}/${y}`,
    });
  }
  return days;
};

export const triggerPDFDownload = (filename: string, invoice: any, userName: string) => {
  if (Platform.OS === 'web') {
    try {
      const esc = (s: string) =>
        (s || '').toString().replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
      let stream = 'BT\n';
      const write = (x: number, y: number, text: string, size: number) => {
        stream += `/F1 ${size} Tf\n1 0 0 1 ${x} ${y} Tm\n(${esc(text)}) Tj\n`;
      };
      const totalNum = parseFloat(invoice.total) || 0;
      const fee = totalNum > 15.0 ? 15.0 : 0;
      const base = (totalNum - fee).toFixed(2);
      write(50, 740, `Invoice ${invoice.id}`, 18);
      write(450, 740, `5minute.`, 22);
      write(50, 665, userName || `Customer`, 10);
      let y = 600;
      write(50, y, `Service`, 10);
      write(300, y, `Quantity`, 10);
      write(400, y, `Unit price (${invoice.currency})`, 10);
      write(500, y, `Total (${invoice.currency})`, 10);
      y -= 25;
      write(50, y, `${invoice.service}`, 10);
      write(300, y, `1`, 10);
      write(400, y, `${base}`, 10);
      write(500, y, `${base}`, 10);
      stream += 'ET\n';
      const length = new Blob([stream]).size;
      const pdfData = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>\nendobj\n4 0 obj\n<< /Length ${length} >>\nstream\n${stream}endstream\nendobj\ntrailer\n<< /Root 1 0 R /Size 5 >>\n%%EOF`;
      const blob = new Blob([pdfData], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {}
  }
};

export const getCatDoesStore = () => {
  const g = global as any;
  if (!g.CatDoesStore) {
    g.CatDoesStore = {
      role: 'buyer',
      activeView: 'menu',
      workspaceActiveView: 'menu',
      serviceStatusTab: 'ACTIVE',
      listeners: [],
      viewListeners: [],
    };
  }
  if (!g.CatDoesStore.workspaceActiveView) {
    g.CatDoesStore.workspaceActiveView = 'menu';
  }
  if (!Array.isArray(g.CatDoesStore.listeners)) {
    g.CatDoesStore.listeners = [];
  }
  if (!Array.isArray(g.CatDoesStore.viewListeners)) {
    g.CatDoesStore.viewListeners = [];
  }
  if (typeof g.CatDoesStore.setRole !== 'function') {
    g.CatDoesStore.setRole = function setRole(r: 'buyer' | 'seller') {
      this.role = r;
      (this.listeners || []).forEach((l: any) => {
        try {
          l(r);
        } catch {}
      });
    };
  }
  if (typeof g.CatDoesStore.subscribe !== 'function') {
    g.CatDoesStore.subscribe = function subscribe(l: any) {
      if (!Array.isArray(this.listeners)) this.listeners = [];
      this.listeners.push(l);
      return () => {
        this.listeners = (this.listeners || []).filter((x: any) => x !== l);
      };
    };
  }
  return g.CatDoesStore;
};

// Match `_layout.tsx` hydration-safe web desktop (>= 1024px non-touch) detection
export function useIsDesktopWebSplit(): boolean {
  const { width: nativeWidth } = useWindowDimensions();
  const [state, setState] = useState({ ready: false, width: 0, isTouch: false });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const update = () => {
      const w = window.innerWidth || document.documentElement?.clientWidth || 0;
      let isTouch = false;
      try {
        const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
        const noHover = window.matchMedia?.('(hover: none)')?.matches;
        isTouch = Boolean(coarse || (noHover && (navigator.maxTouchPoints || 0) > 0));
      } catch {}
      setState({ ready: w > 0, width: w, isTouch });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mq = window.matchMedia?.('(pointer: coarse)');
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
    }
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      if (mq && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', update);
      }
    };
  }, [nativeWidth]);

  return Platform.OS === 'web' && state.ready && !state.isTouch && state.width >= 1024;
}