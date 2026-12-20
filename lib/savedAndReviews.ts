// lib/savedAndReviews.ts (Cloud Saved Providers & Packages + Provider Star Ratings & Comments)
import { Alert, Platform } from 'react-native';
import { supabase } from './supabase';

export const SAVED_PROVIDERS_STORAGE_KEY = '5min_saved_providers_v1';
export const SAVED_PACKAGES_STORAGE_KEY = '5min_saved_packages_v1';

const g = global as any;
if (!g.CatDoesStore || typeof g.CatDoesStore !== 'object') {
  g.CatDoesStore = {};
}
if (!g.CatDoesStore.role) {
  g.CatDoesStore.role = 'buyer';
}
if (!Array.isArray(g.CatDoesStore.listeners)) {
  g.CatDoesStore.listeners = [];
}
if (typeof g.CatDoesStore.setRole !== 'function') {
  g.CatDoesStore.setRole = function setRole(newRole: 'buyer' | 'seller') {
    this.role = newRole;
    if (Array.isArray(this.listeners)) {
      this.listeners.forEach((l: any) => {
        try {
          l(newRole);
        } catch {}
      });
    }
  };
}
if (typeof g.CatDoesStore.subscribe !== 'function') {
  g.CatDoesStore.subscribe = function subscribe(listener: any) {
    if (!Array.isArray(this.listeners)) {
      this.listeners = [];
    }
    this.listeners.push(listener);
    return () => {
      this.listeners = (this.listeners || []).filter((l: any) => l !== listener);
    };
  };
}
if (!Array.isArray(g.CatDoesStore.savedListeners)) {
  g.CatDoesStore.savedListeners = [];
}

export interface ReviewAuthor {
  id: string;
  display_name?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
}

export interface ProviderReview {
  id: string;
  provider_id: string;
  buyer_id: string;
  order_id?: string | null;
  rating: number;
  comment: string;
  created_at: string;
  updated_at?: string;
  buyer?: ReviewAuthor | null;
}

export interface ToggleSaveResult {
  ok: boolean;
  saved: boolean;
  requiresAuth?: boolean;
  error?: string;
}

export function showFeedback(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

function getStoreKey(storageKey: string): 'savedProviders' | 'savedPackages' {
  return storageKey === SAVED_PROVIDERS_STORAGE_KEY ? 'savedProviders' : 'savedPackages';
}

export function readLocalSavedMap(storageKey: string): Record<string, boolean> {
  const storeKey = getStoreKey(storageKey);
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          g.CatDoesStore[storeKey] = parsed;
          return parsed;
        }
      }
    } catch {}
  }
  const mem = g.CatDoesStore?.[storeKey];
  if (mem && typeof mem === 'object') return mem;
  return {};
}

export function writeLocalSavedMap(storageKey: string, nextMap: Record<string, boolean>) {
  const storeKey = getStoreKey(storageKey);
  g.CatDoesStore[storeKey] = nextMap;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextMap));
    } catch {}
  }
}

export function notifySavedChanges() {
  const list = g.CatDoesStore?.savedListeners;
  if (Array.isArray(list)) {
    list.forEach((fn: () => void) => {
      try {
        fn();
      } catch {}
    });
  }
}

export function subscribeSavedChanges(listener: () => void): () => void {
  if (!Array.isArray(g.CatDoesStore.savedListeners)) {
    g.CatDoesStore.savedListeners = [];
  }
  g.CatDoesStore.savedListeners.push(listener);
  return () => {
    g.CatDoesStore.savedListeners = g.CatDoesStore.savedListeners.filter(
      (fn: () => void) => fn !== listener
    );
  };
}

export function isProviderSavedLocally(providerId: string): boolean {
  if (!providerId) return false;
  return Boolean(readLocalSavedMap(SAVED_PROVIDERS_STORAGE_KEY)[providerId]);
}

export function isPackageSavedLocally(serviceId: string): boolean {
  if (!serviceId) return false;
  return Boolean(readLocalSavedMap(SAVED_PACKAGES_STORAGE_KEY)[serviceId]);
}

function setSingleLocalFlag(storageKey: string, itemId: string, saved: boolean) {
  const current = { ...readLocalSavedMap(storageKey) };
  if (saved) current[itemId] = true;
  else delete current[itemId];
  writeLocalSavedMap(storageKey, current);
}

export async function getCurrentUserId(): Promise<string | null> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.user?.id || null;
  } catch {
    return null;
  }
}

export async function fetchSavedProviderIds(): Promise<Set<string>> {
  const userId = await getCurrentUserId();
  if (!userId) {
    writeLocalSavedMap(SAVED_PROVIDERS_STORAGE_KEY, {});
    return new Set();
  }
  const { data, error } = await supabase
    .from('saved_providers')
    .select('provider_id')
    .eq('user_id', userId);

  if (error) {
    console.warn('fetchSavedProviderIds error:', error.message);
    return new Set(Object.keys(readLocalSavedMap(SAVED_PROVIDERS_STORAGE_KEY)));
  }

  const nextMap: Record<string, boolean> = {};
  const ids = new Set<string>();
  (data || []).forEach((row: any) => {
    if (row?.provider_id) {
      const id = String(row.provider_id);
      nextMap[id] = true;
      ids.add(id);
    }
  });
  writeLocalSavedMap(SAVED_PROVIDERS_STORAGE_KEY, nextMap);
  return ids;
}

export async function fetchSavedPackageIds(): Promise<Set<string>> {
  const userId = await getCurrentUserId();
  if (!userId) {
    writeLocalSavedMap(SAVED_PACKAGES_STORAGE_KEY, {});
    return new Set();
  }
  const { data, error } = await supabase
    .from('saved_packages')
    .select('service_id')
    .eq('user_id', userId);

  if (error) {
    console.warn('fetchSavedPackageIds error:', error.message);
    return new Set(Object.keys(readLocalSavedMap(SAVED_PACKAGES_STORAGE_KEY)));
  }

  const nextMap: Record<string, boolean> = {};
  const ids = new Set<string>();
  (data || []).forEach((row: any) => {
    if (row?.service_id) {
      const id = String(row.service_id);
      nextMap[id] = true;
      ids.add(id);
    }
  });
  writeLocalSavedMap(SAVED_PACKAGES_STORAGE_KEY, nextMap);
  return ids;
}

export async function toggleSaveProvider(
  providerId: string,
  desiredSaved?: boolean
): Promise<ToggleSaveResult> {
  if (!providerId) return { ok: false, saved: false, error: 'Missing provider ID.' };

  const userId = await getCurrentUserId();
  if (!userId) {
    return {
      ok: false,
      saved: false,
      requiresAuth: true,
      error: 'Please sign in first to save providers.',
    };
  }

  let nextSaved = desiredSaved;
  if (nextSaved === undefined) {
    const { data: existing } = await supabase
      .from('saved_providers')
      .select('id')
      .eq('user_id', userId)
      .eq('provider_id', providerId)
      .maybeSingle();
    nextSaved = !existing;
  }

  if (nextSaved) {
    const { error } = await supabase
      .from('saved_providers')
      .insert({ user_id: userId, provider_id: providerId });
    if (error && (error as any).code !== '23505') {
      return { ok: false, saved: false, error: error.message };
    }
  } else {
    const { error } = await supabase
      .from('saved_providers')
      .delete()
      .eq('user_id', userId)
      .eq('provider_id', providerId);
    if (error) {
      return { ok: false, saved: true, error: error.message };
    }
  }

  setSingleLocalFlag(SAVED_PROVIDERS_STORAGE_KEY, providerId, nextSaved);
  notifySavedChanges();
  return { ok: true, saved: nextSaved };
}

export async function toggleSavePackage(
  serviceId: string,
  desiredSaved?: boolean
): Promise<ToggleSaveResult> {
  if (!serviceId) return { ok: false, saved: false, error: 'Missing package ID.' };

  const userId = await getCurrentUserId();
  if (!userId) {
    return {
      ok: false,
      saved: false,
      requiresAuth: true,
      error: 'Please sign in first to save service packages.',
    };
  }

  let nextSaved = desiredSaved;
  if (nextSaved === undefined) {
    const { data: existing } = await supabase
      .from('saved_packages')
      .select('id')
      .eq('user_id', userId)
      .eq('service_id', serviceId)
      .maybeSingle();
    nextSaved = !existing;
  }

  if (nextSaved) {
    const { error } = await supabase
      .from('saved_packages')
      .insert({ user_id: userId, service_id: serviceId });
    if (error && (error as any).code !== '23505') {
      return { ok: false, saved: false, error: error.message };
    }
  } else {
    const { error } = await supabase
      .from('saved_packages')
      .delete()
      .eq('user_id', userId)
      .eq('service_id', serviceId);
    if (error) {
      return { ok: false, saved: true, error: error.message };
    }
  }

  setSingleLocalFlag(SAVED_PACKAGES_STORAGE_KEY, serviceId, nextSaved);
  notifySavedChanges();
  return { ok: true, saved: nextSaved };
}

export async function fetchSavedProvidersList(): Promise<{
  requiresAuth: boolean;
  items: any[];
  error?: string;
}> {
  const userId = await getCurrentUserId();
  if (!userId) return { requiresAuth: true, items: [] };

  const { data: rows, error } = await supabase
    .from('saved_providers')
    .select('provider_id, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) return { requiresAuth: false, items: [], error: error.message };
  if (!rows || rows.length === 0) {
    writeLocalSavedMap(SAVED_PROVIDERS_STORAGE_KEY, {});
    return { requiresAuth: false, items: [] };
  }

  const ids = rows.map((r: any) => r.provider_id).filter(Boolean);
  const { data: profilesData, error: profErr } = await supabase
    .from('profiles')
    .select(
      'id, display_name, full_name, avatar_url, title, primary_category, sub_category, service_state, service_areas, is_subscribed, is_featured_ad, license_verified, rating, review_count'
    )
    .in('id', ids);

  if (profErr) return { requiresAuth: false, items: [], error: profErr.message };

  const map: Record<string, any> = {};
  (profilesData || []).forEach((p: any) => {
    map[p.id] = p;
  });

  const nextLocalMap: Record<string, boolean> = {};
  const items = rows
    .map((r: any) => {
      const p = map[r.provider_id];
      if (!p) return null;
      nextLocalMap[p.id] = true;
      return { ...p, saved_at: r.created_at };
    })
    .filter(Boolean);

  writeLocalSavedMap(SAVED_PROVIDERS_STORAGE_KEY, nextLocalMap);
  return { requiresAuth: false, items };
}

export async function fetchSavedPackagesList(): Promise<{
  requiresAuth: boolean;
  items: any[];
  error?: string;
}> {
  const userId = await getCurrentUserId();
  if (!userId) return { requiresAuth: true, items: [] };

  const { data: rows, error } = await supabase
    .from('saved_packages')
    .select('service_id, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) return { requiresAuth: false, items: [], error: error.message };
  if (!rows || rows.length === 0) {
    writeLocalSavedMap(SAVED_PACKAGES_STORAGE_KEY, {});
    return { requiresAuth: false, items: [] };
  }

  const serviceIds = rows.map((r: any) => r.service_id).filter(Boolean);
  const { data: servicesData, error: svcErr } = await supabase
    .from('services')
    .select(
      'id, seller_id, category_name, title, description, price_lite, rating, delivery_days, image_urls, status'
    )
    .in('id', serviceIds);

  if (svcErr) return { requiresAuth: false, items: [], error: svcErr.message };

  const sellerIds = Array.from(
    new Set((servicesData || []).map((s: any) => s.seller_id).filter(Boolean))
  );

  const profileMap: Record<string, any> = {};
  if (sellerIds.length > 0) {
    const { data: sellersData } = await supabase
      .from('profiles')
      .select(
        'id, display_name, full_name, avatar_url, service_state, is_subscribed, license_verified, is_featured_ad'
      )
      .in('id', sellerIds);

    (sellersData || []).forEach((p: any) => {
      profileMap[p.id] = p;
    });
  }

  const serviceMap: Record<string, any> = {};
  (servicesData || []).forEach((s: any) => {
    serviceMap[s.id] = {
      ...s,
      profiles: profileMap[s.seller_id] || null,
    };
  });

  const nextLocalMap: Record<string, boolean> = {};
  const items = rows
    .map((r: any) => {
      const s = serviceMap[r.service_id];
      if (!s) return null;
      nextLocalMap[s.id] = true;
      return { ...s, saved_at: r.created_at };
    })
    .filter(Boolean);

  writeLocalSavedMap(SAVED_PACKAGES_STORAGE_KEY, nextLocalMap);
  return { requiresAuth: false, items };
}

export async function fetchProviderReviews(providerId: string): Promise<{
  reviews: ProviderReview[];
  averageRating: number;
  reviewCount: number;
  error?: string;
}> {
  if (!providerId) return { reviews: [], averageRating: 0, reviewCount: 0 };

  const { data: rows, error } = await supabase
    .from('provider_reviews')
    .select('id, provider_id, buyer_id, order_id, rating, comment, created_at, updated_at')
    .eq('provider_id', providerId)
    .order('created_at', { ascending: false });

  if (error) return { reviews: [], averageRating: 0, reviewCount: 0, error: error.message };
  if (!rows || rows.length === 0) return { reviews: [], averageRating: 0, reviewCount: 0 };

  const buyerIds = Array.from(new Set(rows.map((r: any) => r.buyer_id).filter(Boolean)));
  const buyerMap: Record<string, ReviewAuthor> = {};

  if (buyerIds.length > 0) {
    const { data: buyers } = await supabase
      .from('profiles')
      .select('id, display_name, full_name, avatar_url')
      .in('id', buyerIds);

    (buyers || []).forEach((b: any) => {
      buyerMap[b.id] = b;
    });
  }

  let total = 0;
  const reviews: ProviderReview[] = rows.map((r: any) => {
    total += Number(r.rating || 0);
    return {
      ...r,
      rating: Number(r.rating || 0),
      buyer: buyerMap[r.buyer_id] || null,
    };
  });

  const count = reviews.length;
  const avg = count > 0 ? Math.round((total / count) * 100) / 100 : 0;
  return { reviews, averageRating: avg, reviewCount: count };
}

export async function fetchMyReviewsByBuyer(
  buyerId: string
): Promise<Record<string, ProviderReview>> {
  if (!buyerId) return {};
  const { data, error } = await supabase
    .from('provider_reviews')
    .select('id, provider_id, buyer_id, order_id, rating, comment, created_at, updated_at')
    .eq('buyer_id', buyerId);

  if (error || !data) return {};
  const map: Record<string, ProviderReview> = {};
  data.forEach((row: any) => {
    map[row.provider_id] = {
      ...row,
      rating: Number(row.rating || 0),
    };
  });
  return map;
}

export async function saveProviderReview(params: {
  providerId: string;
  rating: number;
  comment: string;
  orderId?: string | null;
}): Promise<{
  ok: boolean;
  review?: ProviderReview;
  requiresAuth?: boolean;
  error?: string;
}> {
  const { providerId, comment, orderId } = params;
  const userId = await getCurrentUserId();
  if (!userId) {
    return {
      ok: false,
      requiresAuth: true,
      error: 'Please sign in first to leave a rating and review.',
    };
  }
  if (!providerId) return { ok: false, error: 'Missing provider ID.' };
  if (userId === providerId) {
    return { ok: false, error: 'You cannot review your own provider profile.' };
  }

  const safeRating = Math.max(1, Math.min(5, Math.round(Number(params.rating) || 0)));
  if (safeRating < 1 || safeRating > 5) {
    return { ok: false, error: 'Please select a star rating from 1 to 5.' };
  }
  const safeComment = String(comment || '').trim().slice(0, 1000);

  const { data: existing, error: checkErr } = await supabase
    .from('provider_reviews')
    .select('id, order_id')
    .eq('buyer_id', userId)
    .eq('provider_id', providerId)
    .maybeSingle();

  if (checkErr) {
    return { ok: false, error: checkErr.message };
  }

  if (existing?.id) {
    const { data, error } = await supabase
      .from('provider_reviews')
      .update({
        rating: safeRating,
        comment: safeComment,
        order_id: orderId !== undefined ? orderId : existing.order_id,
      })
      .eq('id', existing.id)
      .eq('buyer_id', userId)
      .select('id, provider_id, buyer_id, order_id, rating, comment, created_at, updated_at')
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, review: { ...data, rating: Number(data.rating || 0) } };
  }

  const { data, error } = await supabase
    .from('provider_reviews')
    .insert({
      provider_id: providerId,
      buyer_id: userId,
      order_id: orderId || null,
      rating: safeRating,
      comment: safeComment,
    })
    .select('id, provider_id, buyer_id, order_id, rating, comment, created_at, updated_at')
    .single();

  if (error) {
    const msg =
      String(error.message || '').toLowerCase().includes('row-level security')
        ? 'Only buyers with a completed order from this provider can submit a review.'
        : error.message;
    return { ok: false, error: msg };
  }

  return { ok: true, review: { ...data, rating: Number(data.rating || 0) } };
}

export async function deleteProviderReview(
  providerId: string
): Promise<{ ok: boolean; error?: string }> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: 'Please sign in first.' };

  const { error } = await supabase
    .from('provider_reviews')
    .delete()
    .eq('buyer_id', userId)
    .eq('provider_id', providerId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}