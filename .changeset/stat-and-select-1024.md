---
'@strutvane/design-vivid': patch
---

Dashboard widgets fit narrow columns. In a 1024 px window, a stat value wrapped mid-number ("32,256." / "78") and the widget's period select cut its label ("Last 30 day"). Each widget card is now an inline-size container: a stat value stays on one line and scales with its card (`clamp(1rem, 15cqi, 1.75rem)`), and the period select is compact and as wide as its options, never wider than the card (#26).
