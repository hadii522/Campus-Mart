# CampusMart · Persistent Campus Marketplace

[![Application checks](https://github.com/hadii522/Campus-Mart/actions/workflows/checks.yml/badge.svg)](https://github.com/hadii522/Campus-Mart/actions/workflows/checks.yml)

A React/Redux frontend connected to an Express and MongoDB API: accounts, persisted listing CRUD, buyer-to-seller messages, inbox and an administrator overview. Prices are in PKR. The application starts with an empty database; listings come from actual user actions.

![Listing and buyer-message interface](docs/screenshots/listing.png)

The screenshot was recorded during automated local verification; the pictured account and listing are test records.

## Local setup

Requires Node.js 24 and npm. Docker and cloud accounts are not required.

```sh
npm ci
npm run setup:server
npm run dev:local
```

Open **http://127.0.0.1:5173**. The API listens at **http://127.0.0.1:5000/api**. Register an account using the required campus email domain, then post a listing. No sample accounts or listings are inserted automatically.

The launcher detects a standard Windows MongoDB Community installation, or accepts `MONGOMS_SYSTEM_BINARY` pointing to an installed `mongod`. Otherwise its runtime library downloads MongoDB from the official provider on first start; that download can be large. `npm run setup:server` skips this download during installation. The launcher binds services to loopback and stores database files under `data/mongo`, a generated JWT secret under `data/jwt-secret.txt`, and downloaded runtime files under `data/binaries`. These are ignored by Git. Ctrl+C stops services and preserves stored data.

For an existing MongoDB server, configure the API using [phase2/server/.env.example](phase2/server/.env.example), run `npm start` inside `phase2/server`, then `npm run dev` at the root. Set frontend `VITE_API_URL` when the API URL changes. Passwords are hashed with bcrypt; listing ownership and admin authorization are checked by the server. The email-domain rule checks syntax/domain only: mailbox ownership and university enrollment are not verified. Use only test accounts for a public walkthrough unless real access requirements have been added.

## Verification

```sh
npm test
npm run build
npm run test:api
npm run test:browser
```

- Four frontend-state tests cover persistence boundaries and failed mutations.
- Eight API integration scenarios use an actual isolated MongoDB database, with server-side authentication, ownership, messaging and input validation checks.
- Two browser scenarios cover registration, listing creation/edit/reload, buyer messaging, seller inbox, deletion and mobile layout. Browser tests create test accounts in `data/browser-tests`; stop the normal app before running them. Install a browser with `npx playwright install chromium` or set `CAMPUS_BROWSER`; installed Chrome is detected on Windows.
- CI checks the frontend and the real MongoDB-backed API. API tests use a uniquely named `campusmart_test_*` database and clean up only that database. A separate browser workflow uses another isolated database.

The optional seed script in the server is legacy coursework tooling and is never part of normal startup. [Mobile screenshot](docs/screenshots/mobile.png) · [Engineering log](docs/ENGINEERING_LOG.md).

## Team and scope

Original academic project: Emaan Munib (22L-7509) and Aizaz Haider Goraya (22L-8371). This release completes the API migration and adds reproducible local operation and verification. Buyer-to-seller messages are supported; real-time chat, payments, email verification and production multi-tenant operations are outside this release.
