# React + Vite

## Languages and easy-read mode

The owner app supports English, Hinglish (Hindi written in Latin script), and Hindi. Owners can change the language from the header; the selection is saved in this browser. The login and public application pages also provide a language selector. Easy-read mode is on by default and can be changed from the login page or the owner menu.

When adding interface text, use `useLanguage()` from `src/context/languageStore.js` and wrap the English source text with `t(...)`. Add its Hinglish and Hindi translations to `src/context/LanguageContext.jsx`.

## Install on a phone

The production Owner Admin site is installable as a PWA. Deploy it over HTTPS, open it in a supported mobile browser, then use the browser's **Install app** or **Add to Home Screen** option. The service worker caches the app shell and static assets; subscription, profile, and other API data still require a network connection.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
