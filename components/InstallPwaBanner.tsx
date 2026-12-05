// components/InstallPwaBanner.tsx
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function InstallPwaBanner() {
  const [visible, setVisible] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    // 检测是否已经以 PWA 独立全屏模式运行
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as any)?.standalone === true;

    if (isStandalone) return;

    // 检测是否为 iOS 设备
    const ua = window.navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    if (isIos) {
      setIsIosSafari(true);
      setVisible(true);
      return;
    }

    // 监听 Chrome / Android / Edge 的 PWA 安装事件
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallPress = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  if (!visible) return null;

  return (
    <View style={styles.bannerCard}>
      <View style={styles.badgeBox}>
        <Text style={styles.badgeText}>5m</Text>
      </View>

      <View style={styles.textContainer}>
        <Text style={styles.titleText}>Install 5min App</Text>
        {isIosSafari ? (
          <Text style={styles.subText}>
            Tap Share icon below, then select "Add to Home Screen"
          </Text>
        ) : (
          <Text style={styles.subText}>
            Add to your home screen for instant access
          </Text>
        )}
      </View>

      {!isIosSafari && (
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.installBtn}
          onPress={handleInstallPress}
        >
          <Text style={styles.installBtnText}>Install</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        activeOpacity={0.7}
        style={styles.closeBtn}
        onPress={() => setVisible(false)}
      >
        <Text style={styles.closeBtnText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FDCB02',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  badgeBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FDCB02',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  badgeText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#1E1E1E',
  },
  textContainer: {
    flex: 1,
    paddingRight: 8,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subText: {
    fontSize: 11,
    color: '#CBD5E1',
    marginTop: 2,
    lineHeight: 15,
  },
  installBtn: {
    backgroundColor: '#FDCB02',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  installBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#1E1E1E',
  },
  closeBtn: {
    padding: 6,
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
  },
});