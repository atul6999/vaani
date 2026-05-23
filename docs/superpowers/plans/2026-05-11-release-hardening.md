# Release Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the macOS release path from unsigned packaging only to a locally testable DMG plus ready-to-run icon, signing, notarization, and runtime-bundling scaffolding.

**Architecture:** Keep `npm run dist:mac` as the unsigned local build path and add a separate signed release path that uses Electron Builder's hardened runtime, entitlement files, and an `afterSign` notarization hook. Store app icon and release-support files under `build/`, with tests that verify package metadata and required release files exist.

**Tech Stack:** Electron, electron-vite, electron-builder, @electron/notarize, macOS `iconutil`, Vitest.

---

### Task 1: Release Contract Tests

**Files:**
- Modify: `tests/package-config.test.ts`
- Modify: `tests/macos-release.test.ts`

- [ ] **Step 1: Write failing assertions**

```ts
expect(packageJson.scripts?.['dist:mac:signed']).toContain('electron-builder')
expect(packageJson.build?.mac).toMatchObject({
  icon: 'build/icon.icns',
  hardenedRuntime: true,
  entitlements: 'build/entitlements.mac.plist',
  entitlementsInherit: 'build/entitlements.mac.inherit.plist'
})
expect(packageJson.build?.afterSign).toBe('scripts/notarize-mac.cjs')
```

- [ ] **Step 2: Verify red**

Run: `npm test -- package-config macos-release`

Expected: package-config fails because the release files and package fields do not exist yet.

### Task 2: App Icon Assets

**Files:**
- Create: `scripts/generate-icon.mjs`
- Create: `build/icon.iconset/*`
- Create: `build/icon.icns`
- Modify: `package.json`

- [ ] **Step 1: Generate deterministic icon files**

Run: `node scripts/generate-icon.mjs`

Expected: `build/icon.icns` exists and Electron Builder no longer uses the default Electron icon.

### Task 3: Signing And Notarization Scaffold

**Files:**
- Create: `build/entitlements.mac.plist`
- Create: `build/entitlements.mac.inherit.plist`
- Create: `scripts/notarize-mac.cjs`
- Modify: `package.json`

- [ ] **Step 1: Add hardened runtime config**

Set `mac.hardenedRuntime` to `true` and point Electron Builder at both entitlement plist files.

- [ ] **Step 2: Add a gated notarization hook**

The hook must skip notarization unless signed-release environment variables are present, and it must never hard-code Apple credentials.

### Task 4: Runtime Bundling Decision

**Files:**
- Create: `docs/packaging/local-runtime-bundling.md`
- Modify: `docs/packaging/mac-release-checklist.md`
- Modify: `README.md`

- [ ] **Step 1: Document the release decision**

Document that the DMG excludes local model weights and runtime binaries until a verified runtime is selected; cloud transcription remains the distributable default.

### Task 5: Verification

**Files:**
- Verify: `release/Vaani-0.1.0-arm64.dmg`

- [ ] **Step 1: Run the release checks**

Run:

```bash
npm test
npm run typecheck
npm run build
npm run dist:mac
```

Expected: all tests pass and `release/Vaani-0.1.0-arm64.dmg` is produced.
