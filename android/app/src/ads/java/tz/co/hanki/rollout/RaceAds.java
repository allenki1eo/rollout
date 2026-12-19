package tz.co.hanki.rollout;

import android.app.Activity;
import android.os.SystemClock;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

@CapacitorPlugin(name = "RaceAds")
public class RaceAds extends Plugin {
    private ConsentInformation consent;
    private InterstitialAd cached;
    private long loadedAt;
    private boolean updated, initialized, loading, busy;
    private int generation;

    @Override public void load() {
        Activity activity = getActivity();
        activity.runOnUiThread(() -> {
            consent = UserMessagingPlatform.getConsentInformation(activity);
            consent.requestConsentInfoUpdate(activity, new ConsentRequestParameters.Builder().build(),
                () -> { updated = true; preload(); }, error -> updated = false);
        });
    }

    private boolean active() {
        Activity a = getActivity();
        return a != null && !a.isFinishing() && !a.isDestroyed() && a.hasWindowFocus();
    }

    private void preload() {
        if (!updated || !consent.canRequestAds() || loading || cached != null || busy) return;
        loading = true;
        if (!initialized) {
            MobileAds.initialize(getContext(), status -> getActivity().runOnUiThread(() -> {
                initialized = true;
                loading = false;
                preload();
            }));
            return;
        }
        int version = generation;
        InterstitialAd.load(getContext(), BuildConfig.INTERSTITIAL, new AdRequest.Builder().build(),
            new InterstitialAdLoadCallback() {
                @Override public void onAdLoaded(InterstitialAd ad) {
                    loading = false;
                    if (version != generation || !consent.canRequestAds()) return;
                    loadedAt = SystemClock.elapsedRealtime();
                    cached = ad;
                }
                @Override public void onAdFailedToLoad(LoadAdError error) { loading = false; }
            });
    }

    @PluginMethod public void status(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            JSObject result = new JSObject();
            result.put("enabled", true);
            result.put("privacy", consent != null && consent.getPrivacyOptionsRequirementStatus()
                == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED);
            call.resolve(result);
        });
    }

    private void finish(PluginCall call, boolean shown) {
        busy = false;
        JSObject result = new JSObject();
        result.put("shown", shown);
        call.resolve(result);
        preload();
    }

    @PluginMethod public void privacy(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (busy || !active()) { call.reject("Not available"); return; }
            busy = true;
            cached = null;
            generation++;
            UserMessagingPlatform.showPrivacyOptionsForm(getActivity(), error -> {
                busy = false;
                if (error == null) call.resolve();
                else call.reject("Privacy options unavailable");
                preload();
            });
        });
    }

    @PluginMethod public void results(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (busy || !active() || !updated) { call.resolve(); return; }
            busy = true;
            // Never interrupt a race or put an interstitial behind a consent form.
            if (consent.getConsentStatus() == ConsentInformation.ConsentStatus.REQUIRED) {
                UserMessagingPlatform.loadAndShowConsentFormIfRequired(getActivity(), error -> finish(call, false));
                return;
            }
            if (!consent.canRequestAds() || !call.getBoolean("eligible", false) ||
                    cached == null || SystemClock.elapsedRealtime() - loadedAt >= 3300000) {
                if (SystemClock.elapsedRealtime() - loadedAt >= 3300000) cached = null;
                finish(call, false);
                return;
            }
            InterstitialAd ad = cached;
            cached = null;
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override public void onAdDismissedFullScreenContent() { finish(call, true); }
                @Override public void onAdFailedToShowFullScreenContent(AdError error) { finish(call, false); }
            });
            try { ad.show(getActivity()); }
            catch (RuntimeException error) { finish(call, false); }
        });
    }
}
