package com.playtrustissues.game;

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.UpdateAvailability;

// Sticky immersive full screen: status bar (clock, battery, notifications) and navigation bar stay hidden while playing;
// a swipe from the edge shows them briefly. The canvas also draws under a notch (short-edges cutout mode).
public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      WindowManager.LayoutParams lp = getWindow().getAttributes();
      lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(lp);
    }
    immerse();
    update(true);
  }

  @Override
  public void onResume() { super.onResume(); immerse(); update(false); }

  // A newer version on Google Play: its full-screen update page when the app opens (not when coming back mid-level). On resume, only
  // an update that was already under way goes on. A copy that did not come from Play, or a phone offline, just plays.
  private void update(boolean opening) {
    try {
      AppUpdateManager m = AppUpdateManagerFactory.create(this);
      m.getAppUpdateInfo().addOnSuccessListener(i -> {
        int a = i.updateAvailability();
        boolean go = a == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS || (opening && a == UpdateAvailability.UPDATE_AVAILABLE && i.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE));
        if (go && !isFinishing()) m.startUpdateFlow(i, this, AppUpdateOptions.defaultOptions(AppUpdateType.IMMEDIATE));
      });
    } catch (Exception e) { /* no Play services: no update prompt */ }
  }

  @Override
  public void onWindowFocusChanged(boolean hasFocus) { super.onWindowFocusChanged(hasFocus); if (hasFocus) immerse(); }

  private void immerse() {
    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
    c.hide(WindowInsetsCompat.Type.systemBars());
    c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
  }
}
