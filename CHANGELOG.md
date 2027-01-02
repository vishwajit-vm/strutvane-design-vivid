# @strutvane/design-vivid

## 0.6.1

### Patch Changes

- 0abf7bd: Accepts @strutvane/framework 0.8 and sizes the workspace switcher and user menu popups (ui 0.6.1+).
  
  - `strutvane.compat` becomes `^0.5.0 || ^0.6.0 || ^0.7.0 || ^0.8.0`, so the hub catalogue lists Vivid for framework 0.8, the installer can offer it to new 0.8 apps, and `node strut add` / `remove` on framework 0.8 load it instead of stopping with `incompatible_package`.
  - The workspace switcher and user menu get Vivid rules of their own. `.svv-popover`'s class-level `max-width:calc(100vw - 32px)` beat ui's 24 rem limit, so a long workspace name or email grew the panel to the whole screen; both panels now size to their content between 16 rem and 24 rem (never wider than the screen less 32 px). The workspaces are a vertical list that scrolls under the search box, the user menu is the identity block above a column of rows with the menu hover, and a menu link is a row instead of an accent link. ui's 44 px rows and keyboard outline stay.

## 0.6.0

### Minor Changes

- efa6a49: For `@strutvane/ui` 0.6: Vivid moves to the ui 0.6 line and styles its new board and calendar screens (hub RFC-0037).
  
  - **Peer range:** `@strutvane/ui` is now `^0.6.0` (was `^0.5.0`). A 0.x minor is a new release line, and this release is built and tested on ui 0.6.0. Still on ui 0.5? Keep `@strutvane/design-vivid` 0.5.x: npm picks it for you, and nothing changes there.
  - **Framework lines:** `strutvane.compat` is now `^0.5.0 || ^0.6.0 || ^0.7.0`, so `node strut` loads Vivid on framework 0.5 and 0.6 (the lines ui 0.6 accepts) and on 0.7 once it is out.
  - **Board:** lanes are muted trays of soft-shadow cards; a lifted card gets the focus-ring outline, the pop shadow and a small lift, and the drop target a dashed accent border (never colour alone).
  - **Calendar:** a white card grid with overline weekday headers; today is the gradient disc of the active pill; days of another month use the muted text colour instead of ui's neutral fade, which would take them under AA; events are soft accent chips. On phones an event shows its title (the time stays for screen readers) and its Reschedule button keeps a 24px target.
  - **List view switcher:** Table / Pipeline / … use the sidebar's gradient pill for the current mode.
  
  **Upgrading:** move `@strutvane/ui` to `^0.6.0` and this package to `^0.6.0` together, then run `npm install`.

## 0.5.2

### Patch Changes

- 8e0e86a: Dashboard widgets fit narrow columns. In a 1024 px window, a stat value wrapped mid-number ("32,256." / "78") and the widget's period select cut its label ("Last 30 day"). Each widget card is now an inline-size container: a stat value stays on one line and scales with its card (`clamp(1rem, 15cqi, 1.75rem)`), and the period select is compact and as wide as its options, never wider than the card (#26).

## 0.5.1

### Patch Changes

- 98cc7d9: Declares itself as a design, so `node strut design:use vivid` keeps working on framework 0.6. The package.json now carries the catalogue block (`"strutvane": { "kind": "design", "id": "vivid", ... }`) that framework 0.6 reads to tell a design from any other package; without it, 0.6 refuses the package with `design_not_declared`. No code or styles change.

## 0.5.0

### Minor Changes

- 8e94fb7: Works with `@strutvane/ui` 0.5 and `@strutvane/framework` 0.5 (the 0.5 core train).
  
  - The `@strutvane/ui` peer dependency is now `^0.5.0`.
  - Vivid now styles what ui 0.5 adds: the admin pages add-ons register (timeline tables with tabs, filters and a details panel; dashboards with stat, chart and table widgets on a 12-column grid that stacks on phones) and the list of a record's many-to-many links with its "add a link" picker.
  
  **Upgrading:** move `@strutvane/design-vivid`, `@strutvane/ui`, `@strutvane/framework` and `@strutvane/auth` to `^0.5.0` together, then run `npm install`. Design 0.4 with ui 0.5 fails `npm install` (the peer range doesn't match).

## 0.4.0

### Minor Changes

- 58d71fc: For `@strutvane/ui` 0.4 and `@strutvane/framework` 0.4 (the 0.4 core train).
  
  - The `@strutvane/ui` peer dependency is now `^0.4.0`.
  - No visual or API changes: Vivid looks and behaves as in 0.3.
  
  **Upgrading:** move `@strutvane/design-vivid`, `@strutvane/ui`, `@strutvane/framework` and `@strutvane/auth` to `^0.4.0` together, then run `npm install`. Design 0.3 with ui 0.4 fails `npm install` (the peer range doesn't match).

## 0.3.0

### Minor Changes

- Works with the 0.3 core train: the peer dependency is now `@strutvane/ui` `^0.3.0` (it was
  `^0.2.0-next.1`, which ui 0.3 does not satisfy, so 0.3 apps could not install Vivid). Built and
  tested against the published `@strutvane/ui` 0.3.0 and `@strutvane/framework` 0.3.0. Versions are
  plain 0.x from now on (0.3.0, 0.3.1, ...), no more `-next.N` pre-releases. No change to the look
  or the API.

## 0.2.0-next.1

### Patch Changes

- Requires `@strutvane/ui` `^0.2.0-next.1`, the first ui version on npm (`0.2.0-next.0` was never published), and is tested against exactly that version.

## 0.2.0-next.0

### Minor Changes

- First release of Vivid, the colourful Strutvane admin design ("Colourful, modern dashboards"), built on the `@strutvane/ui` v2 Design contract and passing `designConformance()` in full.
  
  - One `defineDesign()` with every slot: the shell (sidebar with the gradient active pill and a remembered icon rail, sticky top bar, split sign-in, page header), all 16 skins and four original illustrations.
  - OKLCH tokens for light and dark. The accent follows `--brand-hue` and stays WCAG AA at every hue from 0 to 359. `--font-sans`, `--radius` and `--density` all take effect.
  - Plus Jakarta Sans, self-hosted through `@strutvane/design-vivid/fonts.css`.
  - A five-series chart palette led by the brand.
  - Tabler icons from a curated set; add more with `withIcons()`.
  - Styles come only from the nonce'd `<style>` or the static `@strutvane/design-vivid/vivid.css`, never from inline styles. `vividStylesheet()` bakes your brand into a file.
