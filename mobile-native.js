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

  /* ---------------------------------------------------------
     Optional Opt-In Rewarded Ads Bridge (strictly dormant until
     an AdMob Rewarded Ad Unit ID is configured + @capacitor-community/admob
     is installed). Zero forced ads, zero runtime errors when disabled.
     --------------------------------------------------------- */
  const adsConfig = {
    rewardedAdUnitId: '', // Set your AdMob ca-app-pub-... rewarded unit ID to enable opt-in double-coin ads
    isTesting: false,
  };
  let adsInitialized = false;

  async function initAds() {
    if (!isNative || !adsConfig.rewardedAdUnitId || !plugins.AdMob) return false;
    if (adsInitialized) return true;
    try {
      await plugins.AdMob.initialize({ initializeForTesting: !!adsConfig.isTesting });
      adsInitialized = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  function isRewardedReady() {
    return !!(isNative && adsConfig.rewardedAdUnitId && plugins.AdMob);
  }

  async function showRewarded(placement) {
    if (!isRewardedReady()) {
      return { rewarded: false, reason: 'disabled', placement: placement || 'double_coins' };
    }
    try {
      const ok = await initAds();
      if (!ok) return { rewarded: false, reason: 'init_failed' };
      await plugins.AdMob.prepareRewardVideoAd({
        adId: adsConfig.rewardedAdUnitId,
        isTesting: !!adsConfig.isTesting,
      });
      const result = await plugins.AdMob.showRewardVideoAd();
      return { rewarded: !!(result && result.amount), reward: result || null, placement: placement || 'double_coins' };
    } catch (err) {
      return { rewarded: false, reason: (err && err.message) || 'ad_error' };
    }
  }

  window.RolloutNative = {
    isNative,
    initImmersive,
    hideSplash,
    haptic,
    bindNativeEvents,
  };

  window.RolloutAds = {
    get enabled() { return isRewardedReady(); },
    config: adsConfig,
    isReady: isRewardedReady,
    init: initAds,
    showRewarded,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initImmersive, { once: true });
  } else {
    initImmersive();
  }
})();
