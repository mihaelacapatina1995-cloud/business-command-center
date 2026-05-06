# Business Task Dashboard

A simple React and Tailwind CSS task dashboard for three business areas:

- Freedom Clean
- Studio AI Creator
- AXIOMA

It supports creating, editing, deleting, duplicating, filtering, recurring labels, reminders while the dashboard is open, an idea backlog, a monthly calendar view, local browser storage, and CSV export.

## Static App

This project is a static web app. It does not need a backend server or build step.

Open `index.html` directly in a browser, or deploy the folder as a static site.

Local storage is browser-based, so task data is saved on the device/browser where the dashboard is used.

Reminder notifications only work while the dashboard is open in the browser.

## Deploy on Vercel

1. Create a GitHub repository for this folder.
2. Upload or push these files:
   - `index.html`
   - `src/app.js`
   - `README.md`
   - `vercel.json`
3. Go to [Vercel](https://vercel.com) and sign in.
4. Click **Add New Project**.
5. Import the GitHub repository.
6. Leave the framework preset as **Other**.
7. Leave build command empty.
8. Leave output directory empty or set it to `.`.
9. Click **Deploy**.
10. Open the generated Vercel URL.

The app uses CDN-hosted React and Tailwind, so the deployed site needs internet access in the browser.
