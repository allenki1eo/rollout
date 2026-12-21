package tz.co.hanki.rollout;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(RaceAds.class);
        super.onCreate(state);
    }
}
