import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

test("Android TV uses the matching React Native TV fork and opt-in config plugin", () => {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const appDir = path.resolve(currentDir, "..");
  const packageJson = JSON.parse(fs.readFileSync(path.join(appDir, "package.json"), "utf8"));
  const appJson = JSON.parse(fs.readFileSync(path.join(appDir, "app.json"), "utf8"));
  const tvPlugin = appJson.expo.plugins.find(
    (plugin: unknown) => Array.isArray(plugin) && plugin[0] === "@react-native-tvos/config-tv"
  );

  assert.equal(packageJson.dependencies["react-native"], "npm:react-native-tvos@^0.86.3-0");
  assert.ok(packageJson.devDependencies["@react-native-tvos/config-tv"]);
  assert.ok(tvPlugin, "React Native TV config plugin should be registered");
  assert.equal(tvPlugin[1].isTV, false, "phone builds remain the default");
  assert.equal(tvPlugin[1].androidTVRequired, false, "the app remains available on phones");
  assert.equal(tvPlugin[1].androidTVBanner, "./assets/android-tv-banner.png");

  const banner = fs.readFileSync(path.join(appDir, "assets/android-tv-banner.png"));
  assert.equal(banner.readUInt32BE(16), 320, "TV banner is 320 px wide");
  assert.equal(banner.readUInt32BE(20), 180, "TV banner is 180 px high");
});

test("Android TV has a clean-prebuild development command", () => {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const packageJson = JSON.parse(fs.readFileSync(path.resolve(currentDir, "../package.json"), "utf8"));
  assert.match(packageJson.scripts["prebuild:android:tv"], /EXPO_TV=1/);
  assert.match(packageJson.scripts["prebuild:android:tv"], /--clean/);
  assert.match(packageJson.scripts["android:tv"], /prebuild:android:tv/);
});
