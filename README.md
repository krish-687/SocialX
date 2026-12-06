# SocialX — v1.1 (Premium UI)

A responsive social-network frontend built with HTML, CSS and vanilla JavaScript, now with a GSAP-powered motion layer.

## What's new in v1.1
- Real CSS 3D hero: glass cube, orbiting rings, floating chips, pointer-driven tilt, idle sway
- GSAP page-load sequence, scroll-reveal feed, sliding nav indicator, like bursts, animated dialog
- Cursor spotlight borders, 3D card tilt and magnetic buttons (desktop only)
- Drifting starfield background with pointer parallax
- SVG icon set replacing unicode glyphs; refined type scale (min 12px)
- Mobile: working collapsible search, trending chips, messages/settings shortcuts, 44px touch targets, safe-area support
- Fixes: "1 comments" pluralisation, search/like state no longer lost on re-render, Enter sends comments
- Respects `prefers-reduced-motion`; works without GSAP if the CDN is blocked

## Features (all preserved from v1.0)
Home / Explore / Profile feeds, create posts (localStorage), like, comment, share link, search, demo trends and discovery strip.

## Run locally
Use VS Code Live Server or `python3 -m http.server` (the app uses an ES module, so opening the file directly may be blocked by the browser).

## Publish on GitHub Pages
1. Upload all files keeping the folder structure.
2. Settings → Pages → Deploy from a branch → `main` / `(root)`.

GSAP 3.12.5 loads from cdnjs; no build step is needed.

## Limitations
Posts and likes live only in this browser (localStorage). Login, profiles, uploads, messages and notifications are not connected yet.

## Roadmap
- v1.2: Firebase Authentication and profiles
- v1.3: Firestore real-time feed
- v1.4: Image uploads, follow system, notifications
- v1.5: Messaging, accessibility and performance review

Never commit service-account keys; protect Firebase with Authentication and Security Rules.
