# Secret Santa

A gift-exchange app for iPhone, built for a group of friends. Sign in with Google,
start a group, share the code, draw names, and unwrap a present to see who you're
buying for, along with their wish list.

**Live:** https://secret-santa-5ea1b.web.app. On an iPhone, open it in Safari and choose
*Share → Add to Home Screen* to get it as a full-screen app.

It runs entirely on Firebase's free Spark plan: no server code and no Cloud Functions.
The browser talks straight to Firestore, and the security rules hold all the logic
that matters.

## What it does

- **Groups.** Create one with a name, a spending limit and optional draw and exchange
  dates. Friends join with a 6-character code or an invite link. The organizer can edit
  the details, remove people before the draw, or delete the group.
- **The draw.** When everyone's in, the organizer taps *Draw names*. Everyone is seated
  in a random circle and gives to the next seat, so nobody draws themselves and nobody
  is left out.
- **The reveal.** Tap the present to unwrap it: the lid flies off, confetti, and your
  person's name and wish list. After that the group says *Name already pulled*, and you
  can look again anytime.
- **Wish lists.** Up to 10 ideas. Each group gets a copy, and only the person who drew
  you can read it, and only after names are drawn. Edits after the draw show up for
  them live.
- **Feels like an app.** Built for a 390pt-wide screen, installable to the Home Screen,
  with no page bounce, falling snowflakes, and small touches when switching tabs. It
  picks up new versions by itself when you come back to it.

## How the draw stays secret without a server

Firestore holds the circle as two collections under each group:

```
groups/{id}/seats/{uid}       { position }    who sits where
groups/{id}/positions/{n}     { uid, name }   who's in seat n
```

The organizer's phone shuffles the members and writes every seat in one batch, together
with the group's change to `status: 'drawn'`. From then on the rules
([`firestore.rules`](firestore.rules)) only let each person read **their own seat** and
**the position right after it**, which is their person. Nobody can list the circle,
including the organizer.

Wish lists use the same check: `wishlists/{uid}` can be read only by whoever sits in
the seat before that person.

The trade-off: for a moment the shuffle exists on the organizer's phone. The app never
shows it, but a determined, technical organizer could dig it out. Hiding it from
everyone *and* opening every present instantly would need a trusted server, which isn't
available on the free plan. (An earlier version had each person take their own seat,
which was fully secret, but most presents couldn't open until the right person had
drawn. Groups opened that way still work.)

## Tech

- React 19 + Vite, React Router, plain CSS (no UI library)
- Firebase Auth (Google Identity Services button → `signInWithCredential`, with a
  popup/redirect fallback), Cloud Firestore, Firebase Hosting
- Security rules tested with `@firebase/rules-unit-testing` + Vitest (52 tests)
- oxlint

```
src/
  screens/       SignIn, Home, Join, NewGroup (+ Edit), Group, Reveal, WishList, Profile, Legal
  components/    TabBar, Snow, Icons, Google sign-in button, emulator sign-in
  lib/           groups.js (create/join/draw/remove/delete), wishlist.js, revealed.js, format.js
  autoUpdate.js  reloads into a new build when the app comes back to the screen
firestore.rules  all access control
tests/           rules.test.js (Firestore rules), unit/ (helpers)
```

## Run it

```bash
npm install
cp .env.example .env   # fill in your Firebase web config + Google client ID
npm run dev            # http://localhost:5173
```

### With fake accounts (no Firebase project needed)

```bash
npm run dev:emulators  # http://localhost:5174
```

Runs against local Auth and Firestore emulators. The sign-in screen offers test
accounts (Sam, Jordan, Priya, Theo), so you can play every role from one browser.
Everything disappears when you stop it. Needs Java for the emulators.

### Tests

```bash
npm test               # helper unit tests
npm run test:rules     # Firestore security rules against the emulator (needs Java)
npm run lint
```

### Deploy

Set your project ID in `.firebaserc`, then:

```bash
npm run build
npx firebase deploy --only firestore:rules,hosting
```

`firebase.json` serves the page itself with `no-cache` (so phones get updates) and the
hashed assets as immutable.

## Settings

| Variable | |
| --- | --- |
| `VITE_FIREBASE_*` | Firebase web app config (Project settings → Your apps) |
| `VITE_GOOGLE_CLIENT_ID` | Web client ID from Authentication → Google |
| `VITE_CONTACT_EMAIL` | Optional: shown on the Privacy and Terms pages |

`npm run icons` regenerates the Home Screen icons in `public/icons/` from
`scripts/icon.svg`.
