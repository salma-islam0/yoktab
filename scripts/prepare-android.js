/* بيولّد مشروع الأندرويد ويضيف عليه اللي يخصنا: الصلاحيات، نغمة التذكير، أيقونة الإشعار، الأيقونة وشاشة البداية.
   بيشتغل أوتوماتيك على GitHub، ولو بنيتي على جهازك: node scripts/prepare-android.js */
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const sh = (c) => execSync(c, { cwd: root, stdio: 'inherit' });

if (!fs.existsSync(path.join(root, 'android'))) sh('npx cap add android');

// 1) صلاحية المنبّهات الدقيقة
const mf = path.join(root, 'android/app/src/main/AndroidManifest.xml');
let m = fs.readFileSync(mf, 'utf8');
if (!m.includes('USE_EXACT_ALARM')) {
  m = m.replace('<uses-permission android:name="android.permission.INTERNET" />',
    '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />');
  fs.writeFileSync(mf, m);
}

// 2) نغمة التذكير وأيقونة الإشعار
fs.cpSync(path.join(root, 'android-overlay/res'), path.join(root, 'android/app/src/main/res'), { recursive: true });

// 3) أيقونة التطبيق وشاشة البداية من مجلد assets
sh('npx capacitor-assets generate --android');

// 4) نسخ الموقع لمشروع الأندرويد
sh('npx cap sync android');
console.log('تمام: مشروع الأندرويد جاهز.');
