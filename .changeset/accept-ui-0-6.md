---
"@strutvane/design-vivid": minor
---

For `@strutvane/ui` 0.6: Vivid moves to the ui 0.6 line and styles its new board and calendar screens (hub RFC-0037).

- **Peer range:** `@strutvane/ui` is now `^0.6.0` (was `^0.5.0`). A 0.x minor is a new release line, and this release is built and tested on ui 0.6.0. Still on ui 0.5? Keep `@strutvane/design-vivid` 0.5.x: npm picks it for you, and nothing changes there.
- **Framework lines:** `strutvane.compat` is now `^0.5.0 || ^0.6.0 || ^0.7.0`, so `node strut` loads Vivid on framework 0.5 and 0.6 (the lines ui 0.6 accepts) and on 0.7 once it is out.
- **Board:** lanes are muted trays of soft-shadow cards; a lifted card gets the focus-ring outline, the pop shadow and a small lift, and the drop target a dashed accent border (never colour alone).
- **Calendar:** a white card grid with overline weekday headers; today is the gradient disc of the active pill; days of another month use the muted text colour instead of ui's neutral fade, which would take them under AA; events are soft accent chips. On phones an event shows its title (the time stays for screen readers) and its Reschedule button keeps a 24px target.
- **List view switcher:** Table / Pipeline / … use the sidebar's gradient pill for the current mode.

**Upgrading:** move `@strutvane/ui` to `^0.6.0` and this package to `^0.6.0` together, then run `npm install`.
