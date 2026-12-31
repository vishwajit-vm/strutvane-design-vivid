---
'@strutvane/design-vivid': patch
---

Declares itself as a design, so `node strut design:use vivid` keeps working on framework 0.6. The package.json now carries the catalogue block (`"strutvane": { "kind": "design", "id": "vivid", ... }`) that framework 0.6 reads to tell a design from any other package; without it, 0.6 refuses the package with `design_not_declared`. No code or styles change.
