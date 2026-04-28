# Interval — Chrome extension

A toolbar-popup version of Interval. Service-worker-backed timer keeps state in `chrome.storage.local`; `chrome.alarms` fires the cycle-end transition even when the popup is closed.

## Install (unpacked)
1. Open `chrome://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `chrome-ext/` folder.
4. Pin the extension from the puzzle-piece menu.

## Hotkeys
- `Cmd+Shift+P` — play / pause
- `Cmd+Shift+N` — switch mode (rebindable in `chrome://extensions/shortcuts`)

## Caveats vs. the macOS app
- No always-visible floater — only opens as a popup when you click the toolbar icon.
- Service workers can be evicted; the cycle-end alarm survives, but click sounds / live-tick rendering only run while the popup is open.
- Notifications surface on cycle change only.
