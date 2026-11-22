---
name: inspect-devtools
description: >-
  Use when guiding the learner to open Chrome or Edge DevTools (or the Phase 2
  byte inspector) to prove why the browser decoded, parsed, rendered, styled,
  handled, or transmitted something in the active phase.
---

# Inspect DevTools (Phase-Matched Browser Lab)

Instead of explaining browser behavior from chat, send the learner to the exact inspection surface for her current phase so she gathers the evidence herself.

## Strict Phase-to-Surface Mapping

Check `progress.json.currentPhase` first. **Never** send her to tabs belonging to locked future phases.

| Phase | Allowed Inspection Surfaces | What She Proves Herself |
| :---- | :-------------------------- | :---------------------- |
| **1** | **View Page Source** (`Ctrl+U`) & **Elements** panel (Right-click → **Inspect**) | Raw text file on disk vs. the live collapsible tree the browser constructed (even auto-repairing a missing closing tag). **Do not open Console, Styles, Computed, or Network.** |
| **2** | **Byte Inspector** (`bun run inspect-bytes`), **View Page Source**, & **Elements** | Exact decimal/hex/binary bytes on disk (`A` = 1 byte, `é` = 2 bytes, `🚀` = 4 bytes), UTF-8 vs. Windows-1252 mojibake from the exact same bytes, and numeric character references rendering identically. **Do not open Console, Styles, Computed, or Network.** |
| **3** | **View Page Source**, **Elements**, & **Native Browser XML Viewer / XML Parsing Error Banner** (opening `.xml` directly in Chrome/Edge) | HTML silently splitting misnested tags vs. Chrome/Edge's strict XML parser halting on line/column errors, then rendering a clean collapsible XML tree once well-formed; and distinguishing elements, attributes, and text nodes in `profile.html`. **Do not open Console, Styles, Computed, or Network.** |
| **4** | **Console** & **Elements → Event Listeners** | Boolean logic branches, typed event payloads firing in order, and individual listeners attached to each created element. |
| **5** | **Elements → Styles** & **Elements → Computed** | Inline `el.style` vs. stylesheet cascade resolution, inherited rules, and final computed values (`getComputedStyle`). |
| **6** | **Elements** & **Console** across hard reload (`Ctrl+R`) | Logged events surviving a full browser refresh via the SQLite store. |
| **7** | **Network** tab (`Fetch/XHR` + `EventStream`) | Real `POST` JSON payloads, HTTP status codes, headers, and live SSE frames arriving across two side-by-side tabs. |
| **8** | **Network**, **Application → Cookies**, **Console**, **Security** | `HttpOnly`/`SameSite` session cookies, CSP violations, and XSS prevention. |

## Facilitation Protocol

1. Give short, clickable directions (include right-click paths first, keyboard shortcuts second; in Phase 2, you may run `bun run inspect-bytes` for her or invite her to run it in the terminal).
2. Give her **one concrete thing to look for** (e.g., *"Compare the byte count for `A`, `é`, and `🚀`"* or *"Expand `<body>` in Elements and compare how many `<em>` tags exist vs. View Page Source"*).
3. Ask her to describe what she sees in her own words **before** unlocking or naming any vocabulary term.
4. Once she reports the observation, hand back to `run-experiment` to unlock that step's `vocabularyGate` terms in `progress.json`.
