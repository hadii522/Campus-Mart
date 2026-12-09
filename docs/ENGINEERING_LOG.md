# Engineering log

The browser workflow pins Ubuntu 24.04, which is supported by its pinned Playwright browser build. The moving `ubuntu-latest` runner selected Ubuntu 26.04 and failed before running tests; runner compatibility is now explicit.

## 9 December 2026 — Hiring-readiness fixes

| Problem                                                                   | Fix                                                                               | Verification                                     |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------ |
| Missing fetchProducts and local demo state mixed with API accounts        | API-backed async listing slice; persisted CRUD and server ownership checks        | Four state tests, eight real MongoDB API tests   |
| Detail view referenced removed users store and messages were inaccessible | Load details directly from API; expose seller messaging and participant inbox     | Browser workflow with two isolated test accounts |
| Mobile decorative glow caused horizontal scroll                           | Constrain glow to container on small screens                                      | 390px viewport assertions                        |
| Undocumented backend setup and no CI                                      | Local persistent MongoDB launcher, env example, integration and browser workflows | Build and local startup; GitHub checks           |
| Old middleware and dependency findings                                    | Patched upload middleware, compatible security updates and query-parser override  | Production dependency audits                     |
| Invalid prices and weak/invalid account inputs accepted                   | Server-side field validation and password/domain checks                           | Negative API integration cases                   |

Upload filenames use server-generated UUIDs and a validated MIME-to-extension mapping. Unsupported media returns 400; oversized files return 413. Ownership is checked before parsing an edit upload. An integration case verifies that a client-supplied HTML filename cannot make an image upload serve as HTML.
