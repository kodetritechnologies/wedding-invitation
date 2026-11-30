---
# MOBILE RULES (read this file at the start of every task)

## Goal
The user should enjoy using this app on a phone: smooth, readable, touch-friendly, polished like a native app. Desktop view must never break.

## Most important rule
Never judge a page only by reading code. Always open it in the browser tool, look at it, interact with it, fix it, and verify visually again. A page is NOT done until verified in the browser.

## Strict rules
- Do NOT change business logic, API routes, server actions, data fetching, auth, state management, middleware or routing. Only touch layout, styling, spacing, typography, responsiveness and UX details.
- Do NOT add or remove 'use client' / 'use server', and do not move code between server and client components.
- Do NOT rewrite files from scratch. Make minimal, targeted edits in the existing code style.
- Stay consistent with the existing styling approach. Do NOT add new libraries without asking me.
- Keep existing brand colors and design language. Improve, don't replace.
- Work on ONE page/component at a time. Finish and verify it before moving on.

## Mobile standards
- Test widths: 360, 390, 430, 768 px. Desktop 1280px+ must stay unchanged.
- Body text min 16px on mobile (nothing below 12px), line-height 1.5 to 1.7.
- Touch targets min 44x44px with spacing. No hover-only interactions. Add pressed/active states.
- Inputs font-size min 16px (prevents iOS zoom), correct input types/inputmode/autocomplete.
- No horizontal scroll anywhere. Use dvh/svh instead of vh. Respect safe-area insets.
- next/image: correct `sizes`, `priority` only for LCP image, aspect-ratio and object-fit, no layout shift.
- Tables scroll horizontally or become cards. Modals become near full-screen or bottom sheets.
- Subtle light transitions only. Check empty, loading and error states too.
- No console errors or hydration warnings caused by my changes.
---
