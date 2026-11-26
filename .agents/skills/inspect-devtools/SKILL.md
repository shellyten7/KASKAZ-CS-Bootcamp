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
| **1** | **View Page Source** (`Ctrl+U`) & **Elements** panel (Right-click → **Inspect**) | Raw text file on disk vs. the live collapsible tree the browser constructed (even auto-repairing a missing closing tag). **Do not open Console, Stylesheets, Computed, or Network.** |
| **2** | **Byte Inspector** (`bun run inspect-bytes`), **View Page Source**, & **Elements** | Exact decimal/hex/binary bytes on disk (`A` = 1 byte, `é` = 2 bytes, `🚀` = 4 bytes), UTF-8 vs. Windows-1252 garbled text from the exact same bytes, and numeric character references rendering identically. **Do not open Console, Stylesheets, Computed, or Network.** |
| **3** | **View Page Source**, **Elements**, & **Native Browser XML Viewer / XML Parsing Error Banner** (opening `.xml` directly in Chrome/Edge) | HTML silently splitting misnested tags vs. Chrome/Edge's strict XML reader halting on line/column errors, then rendering a clean collapsible XML tree once well-formed; and distinguishing containers, tag settings (attributes), and text in `profile.html`. **Do not open Console, Stylesheets, Computed, or Network.** |
| **4** | **View Page Source** & **Elements (`element.style`)** | How a `style="..."` setting right on one tag paints that single element, how DevTools lists it under `element.style`, and why flipping an HTML checkbox changes the checkbox without changing the styled lamp below it. **Do not teach CSS rulesets, `.css` files, or Console JS.** |
| **5** | **View Page Source**, **Elements** (live tree updates), & **Console** (only if a wire errors) | Watching `onchange="..."` conditional wires rewrite an element's `style="..."` and text live in **Elements** when switches flip (`NOT`, `AND`, `OR`, `XOR`), while seeing duplicated wiring across switches. |
| **6** | **View Page Source**, **Elements**, & **Console** (only if a wire errors) | Watching **View Page Source** still hold the raw math formula `(19 + 23) * 2` while **Elements** and the screen show the single solved answer `84`, catching `"5" + "3" = "53"` text-gluing vs. real math, and triggering Zero / Overflow indicator lamps. |
| **7** | **Elements** & **Console** across **Refresh (`F5` / `Ctrl+R`)** | Seeing a SET/RESET latch and counting register hold changing values inside live **Elements** between clicks—and then watching a page refresh wipe all working memory back to starting HTML. |
| **8** | **View Page Source** & **Elements** | Watching a single click act like one clock step with a conditional stop (`HALT`), and seeing how crowded and fragile **View Page Source** becomes when all rules live inside tangled `onclick="..."` and `style="..."` tag strings. |
| **9** | **Console** & **Elements → Event Listeners** | Seeing clean external TypeScript variables, functions, loops, and typed event records replace inline `onclick` wires (while `el.style` mutations remain inline until Lesson 10). |
| **10** | **Elements → Styles** & **Elements → Computed** | Inline `el.style` vs. shared stylesheet cascade resolution, inherited rules, and final computed values (`getComputedStyle`). |
| **11** | **Elements** & **Console** across hard reload (`Ctrl+R`) | Logged events surviving a full browser refresh via the SQLite store. |
| **12** | **Network** tab (`Fetch/XHR` + `EventStream`) | Real `POST` JSON payloads, HTTP status codes, headers, and live SSE frames arriving across two side-by-side tabs. |
| **13** | **Network**, **Application → Cookies**, **Console**, **Security** | `HttpOnly`/`SameSite` session cookies, Content-Security-Policy (showing why Lesson 5–8 inline `onclick` wires are unsafe!), and injection defense. |

## Facilitation Protocol

1. Give short, clickable directions (include right-click paths first, keyboard shortcuts second; in Phase 2, you may run `bun run inspect-bytes` for her or invite her to run it in the terminal).
2. Give her **one concrete thing to look for** (e.g., *"Compare the byte count for `A`, `é`, and `🚀`"* or *"Expand `<body>` in Elements and compare how many `<em>` tags exist vs. View Page Source"*).
3. Ask her to describe what she sees in her own words **before** unlocking or naming any vocabulary term.
4. Once she reports the observation, hand back to `run-experiment` to unlock that step's `vocabularyGate` terms in `progress.json`.
