# Spotify Clone – React + TypeScript

This is a React component conversion of the supplied `spotify.html` and `spotify.css` project. The original image assets are preserved in `public/assets`.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

## Production build

```bash
npm run build
npm run preview
```

## Component structure

- `src/App.tsx` – page composition
- `src/components/Sidebar.tsx` – navigation and library panel
- `src/components/TopBar.tsx` – history and account actions
- `src/components/MusicSection.tsx` – reusable music section
- `src/components/MusicCard.tsx` – reusable card
- `src/components/MusicPlayer.tsx` – bottom player UI
- `src/data.ts` – card and current-track data
- `src/index.css` – converted and responsive styles

Note: This step converts the original static interface into React components. The player controls are mostly visual at this stage; actual audio streaming, track seeking, playlists, accounts and backend integration are later steps.
