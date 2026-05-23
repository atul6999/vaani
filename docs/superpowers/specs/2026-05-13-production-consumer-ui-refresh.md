# Vaani Production Consumer UI Refresh

## Context

Vaani works as a Mac dictation utility, but the current Home page still feels like a developer dashboard. The first screen says things like "OpenAI transcription", "native macOS permissions", "Run Tests", "Get started", and "Readiness". Those are accurate, but they foreground implementation and setup mechanics rather than the consumer promise: speak naturally, keep writing, and trust that Vaani is ready.

Superwhisper's screenshots and recordings suggest a calmer consumer pattern:

- A compact dark macOS-native shell with one confident primary idea per screen.
- Setup and diagnostics are present, but not the hero message.
- Status appears as subtle availability, not as a checklist-heavy debug panel.
- Modes, models, and shortcuts are expressed as product choices with short labels.
- Empty and ready states use human language: "Try the shortcut", "Start recording", "Turn your voice into polished text".

## Goals

- Make the Home page feel like a polished consumer app, not a readiness console.
- Keep the existing functionality and navigation intact.
- Reduce implementation/vendor language on the first screen.
- Keep diagnostic depth available in Settings and Health without making it the product's identity.
- Use the existing dark visual system, but make it softer, more spacious, and more intentional.

## Non-Goals

- No new backend behavior.
- No new model runtime work.
- No DMG/package build in this pass.
- No complete redesign of every page; this pass focuses on the first impression and copy system.

## Product Language

Use short, user-facing phrases:

- "Ready to dictate" instead of "Ready".
- "Voice model" instead of "OpenAI" on the Home readiness summary.
- "Microphone ready" instead of "Microphone granted".
- "Paste access ready" instead of "Accessibility trusted".
- "Try a dictation" instead of "Run first dictation".
- "Open Settings" instead of "Configure".
- "Check setup" instead of "Run Tests" on Home.

Avoid on Home:

- "OpenAI transcription"
- "native macOS permissions"
- "core services"
- "readiness failures"
- "diagnostics"
- "utility"

Those terms can remain on Settings and Tests where they are expected.

## Home Page Design

### Hero

The hero should feel like the app is already useful. It should show:

- A small status pill with "Ready to dictate" or the current state.
- Headline: "Speak freely. Paste instantly."
- Supporting copy: "Press your shortcut, talk naturally, and Vaani places clean text wherever you were typing."
- Primary action: "Open Settings".
- Secondary action: "Check setup".
- A compact shortcut capsule showing the active shortcut.
- A restrained voice visual that signals recording-to-text without looking like a developer meter.

The hero should use a subtly richer dark panel than the current flat card. Avoid orb decorations and loud gradients.

### Stats

Stats should look like consumer progress, not telemetry. Keep the four existing metrics, but make them read as personal benefit:

- Average speed
- Words captured
- Saved prompts
- Time saved

The cards should be quieter, with smaller labels and one accent per card at most.

### Setup Panel

Rename "Get started" to "Your setup". Rename the supporting line to "These stay ready in the background." Each row should have human labels:

- Voice connected
- Microphone ready
- Paste access ready
- First dictation complete

Completed rows should use a checkmark-like text label ("Done") instead of "OK".

### Readiness Panel

Rename "Readiness" to "System status". The copy should say "A quick view of what Vaani can use right now." Row labels should be:

- Voice model
- Microphone
- Paste access

The values can still include actual model, language, or permission state, but they should be formatted in a user-friendly way.

## Navigation And Sidebar

The sidebar should keep the same pages but feel more like an app:

- Replace single-letter glyphs with stable two-letter labels or product-friendly initials.
- The footer status should show the active shortcut instead of hardcoded "Option + Space".
- Navigation descriptions remain as tooltips, but page subtitles should be less technical.

## Settings And Health

Settings should say "Cloud transcription", "Listening preferences", and "Mac permissions" instead of developer/system phrasing. Technical terms such as OpenAI, API key, and pricing can remain where they are part of a decision the user must make.

The Tests page should be labeled "Health". It should say "Check Vaani", summarize passed items and items needing attention, and keep raw logs behind a "Technical trace" disclosure so troubleshooting remains available without becoming the default experience.

## Visual System

Keep:

- Dark macOS-native base.
- 8px radius maximum for cards and controls.
- Accent green as the primary color.
- Existing grid layout.

Adjust:

- Slightly warmer, less green-heavy dark surfaces.
- Softer borders and a little more contrast between page background and cards.
- Less oversized hero typography inside the app shell.
- Better line-height and shorter copy blocks.
- More deliberate button hierarchy.

## Implementation Plan

1. Add shared presentation helpers for consumer Home copy.
2. Add tests for consumer-facing navigation and onboarding labels.
3. Update Home page copy and layout in `App.tsx`.
4. Update Settings, Health, onboarding, and browser-preview copy.
5. Update Home/sidebar visual treatment in `styles.css`.
6. Run typecheck, tests, and production build.
7. Reload or restart Vaani and inspect the Home page visually.

## Fresh Review

The scope is intentionally narrow enough to ship in one pass. It improves the first impression and the most visible setup surfaces without touching recording, model selection, history storage, or local runtime behavior. The risk is mostly visual regression on smaller screens; the implementation should preserve existing responsive grid constraints and avoid adding new large assets. The spec is not asking for a full Superwhisper clone, which is good: Vaani should borrow the calm, focused feel while keeping its own navigation and local/cloud model roadmap.

There are no unresolved placeholders. The biggest ambiguity is whether "OpenAI" should disappear everywhere. This spec removes vendor-first language from Home while keeping explicit provider names in Settings, Models, and Health where users need clarity.
