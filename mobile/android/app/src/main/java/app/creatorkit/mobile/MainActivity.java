package app.creatorkit.mobile;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import androidx.browser.customtabs.CustomTabsIntent;

public final class MainActivity extends Activity {
    private static final Uri WORKSPACE = Uri.parse("https://creatorkit-app.vercel.app/app");

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        LinearLayout screen = new LinearLayout(this);
        screen.setOrientation(LinearLayout.VERTICAL);
        screen.setGravity(Gravity.CENTER);
        screen.setPadding(dp(28), dp(28), dp(28), dp(28));
        screen.setBackgroundColor(0xff171422);

        ImageView icon = new ImageView(this);
        icon.setImageResource(R.drawable.creatorkit_icon);
        screen.addView(icon, dp(72), dp(72));

        TextView title = new TextView(this);
        title.setText(R.string.app_name);
        title.setTextSize(32);
        title.setTextColor(0xfff4efff);
        title.setGravity(Gravity.CENTER);
        screen.addView(title);

        TextView welcome = new TextView(this);
        welcome.setText(R.string.welcome);
        welcome.setTextSize(20);
        welcome.setTextColor(0xffc8aaff);
        welcome.setGravity(Gravity.CENTER);
        screen.addView(welcome);

        TextView description = new TextView(this);
        description.setText(R.string.description);
        description.setTextSize(16);
        description.setTextColor(0xffddd5eb);
        description.setGravity(Gravity.CENTER);
        description.setPadding(0, dp(16), 0, dp(16));
        screen.addView(description);

        Button open = new Button(this);
        open.setText(R.string.open_workspace);
        open.setOnClickListener(view -> openWorkspace());
        screen.addView(open);
        setContentView(screen);
    }

    private void openWorkspace() {
        try {
            new CustomTabsIntent.Builder().build().launchUrl(this, WORKSPACE);
        } catch (ActivityNotFoundException exception) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_LONG).show();
        }
    }
}
