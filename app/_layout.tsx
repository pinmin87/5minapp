// app/_layout.tsx (Global Anti-Save Media Protection for All Photos & Videos + PWA App Icon Sync)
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

    // 1. Inject Global Anti-Save / Anti-Download CSS across the entire 5minute website
    const styleId = '5min-global-media-protection';
    if (!document.getElementById(styleId)) {
      const styleEl = document.createElement('style');
      styleEl.id = styleId;
      styleEl.textContent = `
        img, video, picture, canvas, [data-protected-media="true"] {
          -webkit-user-select: none !important;
          -moz-user-select: none !important;
          -ms-user-select: none !important;
          user-select: none !important;
          -webkit-touch-callout: none !important;
          -webkit-user-drag: none !important;
          user-drag: none !important;
        }
        video::-internal-media-controls-download-button {
          display: none !important;
        }
        video::-webkit-media-controls-enclosure {
          overflow: hidden !important;
        }
      `;
      document.head.appendChild(styleEl);
    }

    // 2. Block right-click / long-press context menu on all images, videos, and media shields
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName?.toUpperCase();
      if (
        tag === 'IMG' ||
        tag === 'VIDEO' ||
        tag === 'CANVAS' ||
        tag === 'PICTURE' ||
        target.closest('[data-protected-media="true"]') ||
        target.closest('img') ||
        target.closest('video')
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    // 3. Block drag-to-desktop / drag-to-new-tab saving for all photos & videos
    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName?.toUpperCase();
      if (
        tag === 'IMG' ||
        tag === 'VIDEO' ||
        tag === 'CANVAS' ||
        target.closest('[data-protected-media="true"]')
      ) {
        e.preventDefault();
      }
    };

    // 4. Block Ctrl+S / Cmd+S page & media saving shortcut
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('dragstart', handleDragStart, true);
    document.addEventListener('keydown', handleKeyDown, true);

    // 5. Sync Custom Home Screen Logo Icon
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

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('dragstart', handleDragStart, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);

  return <Stack screenOptions={{ headerShown: false }} />;
}