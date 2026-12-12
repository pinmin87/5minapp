// app/_layout.tsx
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';

const APP_ICON_CACHE_KEY = '5min_custom_app_icon_v1';

export default function RootLayout() {
  useEffect(() => {
    if (
      Platform.OS !== 'web' ||
      typeof window === 'undefined' ||
      typeof document === 'undefined'
    ) {
      return;
    }

    const applyIcon = (iconUrl: string) => {
      if (!iconUrl) return;
      try {
        window.localStorage.setItem(APP_ICON_CACHE_KEY, iconUrl);

        const updateLink = (rel: string, sizes?: string) => {
          let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
          if (!el) {
            el = document.createElement('link');
            el.rel = rel;
            if (sizes) el.setAttribute('sizes', sizes);
            document.head.appendChild(el);
          }
          el.href = iconUrl;
        };

        updateLink('apple-touch-icon', '180x180');
        updateLink('icon', '512x512');
        updateLink('shortcut icon');

        const manifest = {
          name: '5minute.',
          short_name: '5minute.',
          start_url: '/',
          display: 'standalone',
          background_color: '#FFFFFF',
          theme_color: '#FDCB02',
          icons: [
            { src: iconUrl, sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
            { src: iconUrl, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        };
        const blob = new Blob([JSON.stringify(manifest)], {
          type: 'application/manifest+json',
        });
        let mLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
        if (!mLink) {
          mLink = document.createElement('link');
          mLink.rel = 'manifest';
          document.head.appendChild(mLink);
        }
        mLink.href = URL.createObjectURL(blob);
      } catch {}
    };

    try {
      const cached = window.localStorage.getItem(APP_ICON_CACHE_KEY);
      if (cached) applyIcon(cached);
    } catch {}

    supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'app_icon_url')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value) applyIcon(data.value);
      });
  }, []);

  return <Stack screenOptions={{ headerShown: false }} />;
}