---
"@strutvane/design-vivid": patch
---

Accepts @strutvane/framework 0.8 and sizes the workspace switcher and user menu popups (ui 0.6.1+).

- `strutvane.compat` becomes `^0.5.0 || ^0.6.0 || ^0.7.0 || ^0.8.0`, so the hub catalogue lists Vivid for framework 0.8, the installer can offer it to new 0.8 apps, and `node strut add` / `remove` on framework 0.8 load it instead of stopping with `incompatible_package`.
- The workspace switcher and user menu get Vivid rules of their own. `.svv-popover`'s class-level `max-width:calc(100vw - 32px)` beat ui's 24 rem limit, so a long workspace name or email grew the panel to the whole screen; both panels now size to their content between 16 rem and 24 rem (never wider than the screen less 32 px). The workspaces are a vertical list that scrolls under the search box, the user menu is the identity block above a column of rows with the menu hover, and a menu link is a row instead of an accent link. ui's 44 px rows and keyboard outline stay.
