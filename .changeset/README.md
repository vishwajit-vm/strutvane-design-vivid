# Changesets

Every pull request that changes the published package adds a changeset:

```bash
npx changeset
```

Before 1.0, breaking changes ride a **minor** bump (blueprint §8, CONSISTENCY item 128); never pick
`major`. Versions are plain 0.x (0.3.0, 0.3.1, ...; CONSISTENCY #137), in step with
the core train. The release workflow turns pending changesets into a version bump and a CHANGELOG
entry and stages the release on npm.
