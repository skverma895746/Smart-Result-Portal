# CT-Result Portal (Pure JS + Firebase)

A zero-build, pure HTML/CSS/Vanilla JavaScript + Firebase (Authentication & Cloud Firestore) student internal assessment result portal that works for **any college**.

## Features
- **Pure JavaScript (ES Modules)** — No React, Vite, Express, or Node backend required.
- **Firebase Auth + Firestore** — Student search by **Year (`1st Year`–`4th Year`), Branch, Semester, Exam, and Roll Number**, single-admin registration lock, full result CRUD, Year/Branch/Semester filters, and print-ready marksheet with pass/fail indicator.
- **Excel / CSV Bulk Upload** — Import `.xlsx`, `.xls`, or `.csv` files directly from **Admin Dashboard → Upload Result → Excel / CSV Upload** with preview, duplicate handling (`Skip` / `Update`), and one-click sample template download.
- **Dynamic College Branding, Logo & Hero Image** — Customize college name, portal title, tagline, college logo (URL or file upload), and hero/campus image (URL or file upload) live from **Admin Dashboard → Settings** or in `js/portal-config.js`.
- **Local Preview Mode** — Works out-of-the-box using `localStorage` before you add your Firebase configuration.

## Quick Setup (Adding Your Firebase Config)
1. Create a project in [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Email/Password**, create your single admin user under **Authentication → Users → Add user**, and disable public sign-ups under **Authentication → Settings → User actions**.
3. Create a **Cloud Firestore** database and publish the rules from `firestore.rules` (**no manual collections needed** — `results` and `settings` are created automatically on first save).
4. Open `js/firebase-config.js` and paste your `firebaseConfig` object from **Project Settings → Your apps**.
5. Serve the folder using VS Code **Live Server**, `npx serve .`, or deploy with `firebase deploy`.
