/* =========================================================
   Rollout Mobile Native Bridge (Capacitor Android + Web fallback)
   ========================================================= */
(function () {
  const cap = typeof window !== 'undefined' ? window.Capacitor : null;
  const plugins = (cap && cap.Plugins) || {};
  const isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());

  let lastBackAt = 0;

  async function initImmersive() {
    if (!isNative) return;
    try {
      if (plugins.StatusBar) {
        await plugins.StatusBar.setOverlaysWebView({ overlay: true });
        await plugins.StatusBar.setBackgroundColor({ color: '#0d1020' });
        await plugins.StatusBar.setStyle({ style: 'DARK' });
        await plugins.StatusBar.hide();
      }
    } catch (_) {}
  }

  function hideSplash() {
    if (!isNative) return;
    try {
      if (plugins.SplashScreen && typeof plugins.SplashScreen.hide === 'function') {
        plugins.SplashScreen.hide({ fadeOutDuration: 260 });
      }
    } catch (_) {}
  }

  function haptic(kind) {
    if (!isNative || !plugins.Haptics) return;
    try {
      if (kind === 'win') {
        plugins.Haptics.notification({ type: 'SUCCESS' });
      } else if (kind === 'knockout') {
        plugins.Haptics.notification({ type: 'WARNING' });
      } else if (kind === 'heavy') {
        plugins.Haptics.impact({ style: 'HEAVY' });
      } else if (kind === 'medium') {
        plugins.Haptics.impact({ style: 'MEDIUM' });
      } else if (kind === 'tick') {
        plugins.Haptics.selectionChanged();
      } else {
        plugins.Haptics.impact({ style: 'LIGHT' });
      }
    } catch (_) {}
  }

  function bindNativeEvents(hooks) {
    if (!isNative || !plugins.App) return;

    // Hardware Android Back button
    plugins.App.addListener('backButton', () => {
      if (hooks && typeof hooks.onBack === 'function') {
        const handled = hooks.onBack();
        if (handled) return;
      }
      const now = Date.now();
      if (now - lastBackAt < 2200) {
        plugins.App.exitApp();
      } else {
        lastBackAt = now;
        if (hooks && typeof hooks.toast === 'function') {
          hooks.toast('Press back again to exit');
        }
      }
    });

    // App background / foreground lifecycle
    plugins.App.addListener('appStateChange', ({ isActive }) => {
      if (hooks && typeof hooks.onStateChange === 'function') {
        hooks.onStateChange(!!isActive);
      }
      if (isActive) initImmersive();
    });
  }

  window.RolloutNative = {
    isNative,
    initImmersive,
    hideSplash,
    haptic,
    bindNativeEvents,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initImmersive, { once: true });
  } else {
    initImmersive();
  }
})();
