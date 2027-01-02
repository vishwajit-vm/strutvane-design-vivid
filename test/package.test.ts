/**
 * Package hygiene (production-readiness gate R5, the parts a unit test can see): peers, engines,
 * ESM exports for the JS and the two CSS files, no local-only dependency specs, the version
 * line (plain 0.x, CONSISTENCY #137) and the files that must ship.
 */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

interface PackageJson {
  readonly name: string
  readonly version: string
  readonly type: string
  readonly license: string
  readonly sideEffects: readonly string[]
  readonly engines: { readonly node: string }
  readonly exports: Record<string, string | Record<string, string>>
  readonly files: readonly string[]
  readonly dependencies: Record<string, string>
  readonly peerDependencies: Record<string, string>
  readonly devDependencies: Record<string, string>
  readonly publishConfig: { readonly access: string; readonly provenance: boolean }
  readonly homepage: string
  readonly strutvane: Record<string, unknown>
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as PackageJson

describe('package.json', () => {
  it('is the ESM package @strutvane/design-vivid, MIT, public with provenance', () => {
    expect(pkg.name).toBe('@strutvane/design-vivid')
    expect(pkg.type).toBe('module')
    expect(pkg.license).toBe('MIT')
    expect(pkg.publishConfig).toEqual({ access: 'public', provenance: true })
  })

  it('leaves pre mode, so the next release is a plain 0.x version (CONSISTENCY #137)', () => {
    // Decision #137: no more `-next.N` releases. `changeset pre exit` sets pre.json to "exit" and
    // keeps the published 0.2.0-next.N until `changeset version` turns it into a plain 0.x
    // version and deletes pre.json. Either state is valid; staying in pre mode is not.
    expect(pkg.version).toMatch(/^0\.\d+\.\d+(-next\.\d+)?$/)
    if (/-next\.\d+$/.test(pkg.version)) {
      const pre = JSON.parse(readFileSync('.changeset/pre.json', 'utf8')) as { mode: string }
      expect(pre.mode).toBe('exit')
    } else {
      expect(existsSync('.changeset/pre.json')).toBe(false)
    }
  })

  it('needs Node 24.3 or newer', () => {
    expect(pkg.engines.node).toBe('>=24.3')
  })

  it('has @strutvane/ui and react as peers, never as dependencies', () => {
    // ui 0.6 is the line this release is built and tested on (it adds the board and calendar
    // screens Vivid styles). Apps still on ui 0.5 keep design-vivid 0.5.x, which npm picks for them.
    expect(pkg.peerDependencies).toEqual({ '@strutvane/ui': '^0.6.0', react: '^19.2.0' })
    expect(pkg.dependencies['@strutvane/ui']).toBeUndefined()
    expect(pkg.dependencies['react']).toBeUndefined()
  })

  it('never depends on the framework at runtime; it is pinned for tests only, as a peer of ui', () => {
    // A design draws what ui hands it and never imports the framework. ui needs the framework as a
    // peer, so the tests pin the published version that ui's peer range accepts.
    expect(pkg.dependencies['@strutvane/framework']).toBeUndefined()
    expect(pkg.peerDependencies['@strutvane/framework']).toBeUndefined()
    expect(pkg.devDependencies['@strutvane/framework']).toMatch(/^0\.6\.\d+$/)
  })

  it('tests against the exact ui version the peer range starts at', () => {
    // The peer floor must be a published ui version that this repo's own tests ran against.
    expect(`^${pkg.devDependencies['@strutvane/ui']}`).toBe(pkg.peerDependencies['@strutvane/ui'])
  })

  it('pins every dependency to an exact registry version (no file:, link: or ranges)', () => {
    for (const field of [pkg.dependencies, pkg.devDependencies])
      for (const [name, spec] of Object.entries(field))
        expect(spec, `${name}@${spec}`).toMatch(/^\d+\.\d+\.\d+(?:-[\w.]+)?$/)
  })

  it('exports the JS entry (types first) and the two CSS files', () => {
    expect(pkg.exports['.']).toEqual({
      types: './dist/index.d.mts',
      default: './dist/index.mjs',
    })
    expect(Object.keys(pkg.exports['.'] as Record<string, string>)[0]).toBe('types')
    expect(pkg.exports['./vivid.css']).toBe('./dist/vivid.css')
    expect(pkg.exports['./fonts.css']).toBe('./dist/fonts.css')
  })

  it('marks only the CSS as having side effects, so bundlers tree-shake the rest', () => {
    expect(pkg.sideEffects).toEqual(['*.css'])
  })

  it('ships dist and the docs, and the docs exist', () => {
    expect(pkg.files).toEqual(['dist', 'README.md', 'DESIGN.md', 'CHANGELOG.md', 'LICENSE'])
    for (const file of ['README.md', 'DESIGN.md', 'CHANGELOG.md', 'LICENSE'])
      expect(existsSync(file), file).toBe(true)
  })

  it('declares the catalogue block of a design package, so design:use accepts it', () => {
    // Framework 0.6 builds `node strut design:use` from the catalogue: a package counts as a design
    // only when it is `@strutvane/design-<id>` and its `strutvane` block says kind "design" with the
    // same id. Without the block it is refused (design_not_declared), as 0.5.0 would be.
    expect(pkg.strutvane).toMatchObject({
      kind: 'design',
      id: 'vivid',
      displayName: 'Vivid',
      category: 'design',
      docs: pkg.homepage,
    })
    expect(pkg.name).toBe(`@strutvane/design-${String(pkg.strutvane['id'])}`)
    expect(pkg.strutvane['compat']).toBe('^0.5.0 || ^0.6.0 || ^0.7.0 || ^0.8.0')
    expect(pkg.strutvane['tags']).toContain('design')
    // Crisp is the installer's default design; Vivid never claims the "default" tag.
    expect(pkg.strutvane['tags']).not.toContain('default')
  })
})

describe('strutvane.compat (the framework lines `node strut` loads Vivid on)', () => {
  // The framework CLI refuses a package whose compat does not accept its own version
  // (`incompatible_package`, exit 7). compat names framework lines, not ui lines: Vivid never
  // imports the framework, so it runs on every framework line the tested ui accepts, plus 0.7 and
  // 0.8, so the 0.8 CLI loads it and the hub catalogue offers it to 0.8 apps (crisp and strata do
  // the same).
  const lines = (range: string): number[] =>
    range.split('||').map((part) => {
      const match = /^\^0\.(\d+)\.0$/.exec(part.trim())
      expect(
        match,
        `"${part.trim()}" in "${range}" is a caret range on a whole 0.x line`,
      ).not.toBeNull()
      return Number(match?.[1])
    })
  const compat = String(pkg.strutvane['compat'])
  const ui = JSON.parse(readFileSync('node_modules/@strutvane/ui/package.json', 'utf8')) as {
    readonly version: string
    readonly peerDependencies: Record<string, string>
  }

  it('is a list of whole 0.x lines, oldest first, with no gaps', () => {
    const minors = lines(compat)
    minors.forEach((minor, i) => {
      if (i > 0) expect(minor).toBe((minors[i - 1] ?? Number.NaN) + 1)
    })
  })

  it('covers every framework line the tested ui accepts', () => {
    // The installed ui is the one the tests ran against (npm ci from the lockfile).
    expect(ui.version).toBe(pkg.devDependencies['@strutvane/ui'])
    for (const minor of lines(ui.peerDependencies['@strutvane/framework'] ?? ''))
      expect(lines(compat)).toContain(minor)
  })

  it('covers the framework the tests run against, and the 0.7 and 0.8 lines', () => {
    const tested = /^0\.(\d+)\./.exec(pkg.devDependencies['@strutvane/framework'] ?? '')
    expect(tested).not.toBeNull()
    expect(lines(compat)).toContain(Number(tested?.[1]))
    expect(lines(compat)).toContain(7)
    expect(lines(compat)).toContain(8)
  })
})
