# DinoWiki technical debt

## Circular Reveal — flicker when switching themes in Chrome Dev

**Status — open.** The project owner reproduced the defect again after the fixes in `establish-design-system`. The rest of the design passed visual review. Further diagnosis was deferred.

### Observed behavior

On `/ru/dev/design-system`, switch themes with the Sun/Moon button using the normal motion settings. The owner observed that after roughly four switches the new theme may appear early, briefly show one frame of the old theme, and reappear. The click count is approximate. The expected behavior is a continuous 500 ms reveal from the button using Standard easing. If a transition is interrupted, the latest click takes priority.

### Checks and changes so far

- Interrupting the transition reproduced a jump in an area far from the button. Forcing completion removed the mask, so the next snapshot could capture a fully recolored page. Passing the radius to a new pair of snapshots added an extra frame in WebKit.
- In the [theme toggle](../../apps/web/src/app/[locale]/shell/theme-toggle.tsx), another click reverses the active animation on the same pair of snapshots. The next-themes update is synchronized with snapshot capture and transition completion. The fix checks that handlers are current, handles repeated clicks in the button area, and cleans up temporary styles.
- The [global styles](../../apps/web/src/app/globals.css) disable the default group animations and snapshot blending. The new snapshot's mask holds its boundary values before the animation starts and after it ends.
- Automated runs in Chromium 162 and WebKit 27.2 checked 20 complete transitions, 10 rapid pairs, and a sequence of 21 clicks in each browser. Sampled frames showed no recurrence. A single-frame flicker could still have gone undetected. The cause of the residual flicker in Chrome Dev remains unknown.

### Verification when work resumes

- [ ] Record the exact Chrome Dev version, OS, refresh rate, zoom, hardware acceleration setting, and build mode. Reproduce in a visible window on the original page and on the internal page in development. Compare against the public page in production.
- [ ] In both directions, test full transitions and clicks before the 500 ms transition ends. Repeat at least 20 switches in Chrome Dev, stable Chromium, and WebKit. Record the intervals and which switch first fails.
- [ ] Compare frame-by-frame recordings of the area near the button and the far corner with changes to the root element's class and color scheme, the next-themes value, the ready, updateCallbackDone, and finished events, mask state, and snapshot layer cleanup. Track failures in uninterrupted and interrupted transitions separately.
- [ ] Confirm that no frame briefly reverts to the old theme, the last selection persists after reloading, and no handlers or animations linger. Check instantaneous switching with reduced motion and when the API is unavailable. Preserve the 500 ms duration and button accessibility, and avoid artificial delays.
- [ ] Obtain visual confirmation in the environment where the defect was observed before closing the issue.

## Outstanding design system checks

When [establish-design-system](../../openspec/changes/archive/2026-12-22-establish-design-system/tasks.md) was archived, the project owner approved deferring three checks. All three are still open.

- [ ] **3.4 — refresh error announcement.** Trigger a refresh failure while data is visible. With a real screen reader, verify that the message is announced once and that rerendering does not cause another announcement. Error visibility and data retention have already been checked.
- [ ] **4.2 — performance on a physical mobile device.** Compare the original and internal pages for response latency, layout shifts when local fonts load, and transition smoothness. Test Safari on an iPhone. Earlier checks used touch and narrow-viewport emulation.
- [ ] **5.3 — comprehensive screen reader check.** In both locales and themes, verify the toggle name, tooltip, dialog focus and focus restoration, field messages, and loading messages. Confirm that decorative Skeleton bars are silent. Record results for each scenario and link them to the separate 3.4 check. Keyboard behavior and the accessibility tree were checked earlier.

## Outstanding App Shell checks

Historical tasks are tracked in the [original archive](../../openspec/changes/archive/2026-12-22-establish-app-shell/tasks.md). Verify the current Topbar and Drawer against app-shell.

- [x] **1.1 — navigation.** Home and Catalogue are public. Verified active links, locale and Back/Forward in EN/RU in Chromium and WebKit on 7156029. Repeat after menu changes. The former sidebar preference no longer applies.
- [ ] **4.2 — browser zoom.** With user zoom, verify mode switching, focus visibility, overflow, and access to the menu and settings. Viewport width checks were carried out separately.
- [ ] **4.2 — physical mobile device.** Verify safe areas, the menu, touch interaction, background scroll lock, and focus restoration. Earlier checks used touch emulation.
- [ ] **4.2 — real screen reader.** In both locales, verify button names and states, including the menu trigger, the current item, the modal panel, and focus movement. See Z-Shell for interrupted keyboard navigation.

## Outstanding dinosaur catalog checks

Visual review is complete. Task 4.1 remains open in the [archived task list](../../openspec/changes/archive/2026-12-23-establish-dinosaur-catalog/tasks.md). Browser checks ran in Chromium and WebKit and covered touch emulation, reduced motion, and the accessibility tree.

- [ ] **Real screen reader.** In both locales, verify announcements for the result count, refresh and error states, and the accessible names of the search field, clear button, and pagination arrows. Verify that pagination announces the results heading and that clearing preserves focus in the search field.
- [ ] **Physical mobile device.** Verify touch pagination, search with the on-screen keyboard, grid stability, and scroll position restoration on return from a genus page. Include slow API responses and reduced motion.

## Expanded taxon name search

**Status — backlog for a separate OpenSpec change.** Local catalog search currently matches a genus's canonical name and display name. For example, `Rex`, `Рекс`, `T. rex`, and `T-Rex` do not find `Tyrannosaurus`.

Consider full scientific species names, common abbreviations, alternative names, and transliteration. Define query normalization and relevance ranking. Test both locales across multiple genera and species while keeping each result addressable by the canonical genus key. Use shared rules for this behavior.

## Migration follow-up at 7156029

These items remain open until the indicated regression checks pass. Finding IDs refer to the audit-code-conventions report.

- [x] D1 — All four web methods validate successful responses before Query. Verified HTTP status preservation, retries and cancellation.
- [x] R1 — pending search survives a new tab, a prevented click and same-URL navigation. Confirmed departure, delayed routing and history in Chromium.
- [x] R2 — loading and 404 name the requested genus in both locales. A failed refresh retains the description.
- [x] X1 — verified both name fragments and the selected axe rules in the header and drawer in EN/RU. Removed the exception.
- [x] X2 — localized titles distinguish public routes and preserve the canonical genus across locale and history changes.
- [ ] B — verify native Safari, physical touch, browser zoom at 200%, screen reader announcements and voice control by visible language name. See the correct-web-interactions verification report for the emulated coverage.
- [ ] **Z-Catalog · P1 · web/catalog.** Confirmed in both engines and locales. Block JS, type Tyranno and release JS. The field clears and the original results remain. Before acceptance, preserve the draft and apply it once with correct history, pagination and IME handling. Keep a delayed-script regression alongside the normal readiness check.
- [ ] **Z-Shell · P1 · web/app.** After Escape and a rapid 1023 → 1024 → 1023 resize, Chromium can leave focus on body with reduced or disabled motion. Verify visible focus and background access after keyboard and touch dismissal before acceptance.
- [ ] **Z-CI · tooling.** An empty suite fails, a partial skip may pass. Review scenario lists on suite or runner changes. Require an explanation for skips.
- [ ] **Z-Perf · web.** Aardonyx needs two server GETs. After 500 page changes and leaving the catalog, 501 position keys remain. Reassess on proxy or history changes or measured user impact. Preserve real 404s and Back restoration. No leak established.
- [ ] **Z-Review · web tests.** Review dynamic DOM bindings, hydration error patterns and any complex test expressions when touching the harness. Simple locator expressions are accepted. Revisit ignoreVoid on Query upgrades or changes to refetch error handling.
