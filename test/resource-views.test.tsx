// @vitest-environment jsdom
/**
 * ui 0.6's board and calendar screens (hub RFC-0037) and the list's view switcher, drawn with
 * Vivid inside the real `<StrutvaneApp>`. `designConformance()` has no reference screen for them
 * yet, so this file holds Vivid to the same bar there: axe-clean in both themes, nothing wider than
 * the page, no inline style on anything Vivid draws, and Vivid's own rules for every part it styles
 * (the lifted card and today's date included).
 *
 * The API is a small fake of what the framework and `@strutvane/resource-views` serve: a manifest
 * with a `Deal` (enum `stage`, integer `position`) and a `Visit` (timestamps), the board and
 * calendar entries, and the two list routes.
 */

import { DesignProvider } from '@strutvane/ui/design'
import { StrutvaneApp } from '@strutvane/ui/react'
import { axeViolations, checkOverflowDom, mount, type RenderedScreen } from '@strutvane/ui/testing'
import { fireEvent, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { vivid } from '../src/index.ts'
import { VIVID_STYLESHEET } from '../src/styles.ts'

const THEMES = ['light', 'dark'] as const

/** A field descriptor as the manifest sends it (wire JSON; the design never imports the framework). */
const field = (f: { name: string; type: string; label: string } & Record<string, unknown>) => ({
  required: false,
  nullable: true,
  unique: false,
  readOnly: false,
  writeOnce: false,
  filterOperators: [],
  sortable: true,
  searchable: false,
  ...f,
})

/** A resource descriptor with full capabilities for the signed-in admin. */
const resource = (r: Record<string, unknown>) => ({
  actions: [],
  capabilities: {
    list: true,
    view: true,
    create: true,
    update: true,
    delete: true,
    restore: false,
    export: false,
  },
  softDeletes: false,
  tenantScoped: false,
  audited: false,
  ...r,
})

const deals = resource({
  name: 'Deal',
  path: 'deals',
  label: 'Deal',
  pluralLabel: 'Deals',
  titleField: 'name',
  fields: [
    field({ name: 'id', type: 'id', label: 'ID', readOnly: true, nullable: false }),
    field({ name: 'name', type: 'string', label: 'Name' }),
    field({ name: 'amount', type: 'decimal', label: 'Amount' }),
    field({
      name: 'stage',
      type: 'enum',
      label: 'Stage',
      enumValues: ['lead', 'qualified', 'won'],
      filterOperators: ['eq'],
    }),
    field({ name: 'position', type: 'integer', label: 'Position' }),
  ],
})

const visits = resource({
  name: 'Visit',
  path: 'visits',
  label: 'Visit',
  pluralLabel: 'Visits',
  titleField: 'title',
  fields: [
    field({ name: 'id', type: 'id', label: 'ID', readOnly: true, nullable: false }),
    field({ name: 'title', type: 'string', label: 'Title' }),
    field({ name: 'starts_at', type: 'datetime', label: 'Starts' }),
    field({ name: 'ends_at', type: 'datetime', label: 'Ends' }),
  ],
})

const manifest = {
  manifestVersion: 1,
  app: { name: 'Northwind', apiVersion: 'v1' },
  generatedAt: '2026-03-01T00:00:00.000Z',
  resources: [deals, visits],
  screensVersion: 1,
  screens: [
    {
      id: 'resource-views.pipeline',
      type: 'resource-board',
      typeVersion: 1,
      path: '/views/pipeline',
      title: 'Pipeline',
      nav: { group: 'Sales', icon: 'columns', order: 1 },
      resource: 'Deal',
      primaryKey: 'id',
      groupBy: 'stage',
      lanes: [
        { value: 'lead', label: 'Lead' },
        { value: 'qualified', label: 'Qualified' },
        { value: 'won', label: 'Won' },
      ],
      position: 'position',
      positionKind: 'integer',
      sort: ['position', 'id'],
      titleField: 'name',
      cardFields: ['amount'],
      pageSize: 25,
      movable: true,
    },
    {
      id: 'resource-views.visits',
      type: 'resource-calendar',
      typeVersion: 1,
      path: '/views/visits',
      title: 'Visits',
      nav: { group: 'Sales', icon: 'calendar', order: 2 },
      resource: 'Visit',
      primaryKey: 'id',
      start: 'starts_at',
      end: 'ends_at',
      endNullable: true,
      allDay: false,
      titleField: 'title',
      cardFields: [],
      views: ['month', 'week'],
      weekStartsOn: 1,
      slotMinutes: 30,
      pageSize: 100,
      maxEvents: 500,
      movable: true,
    },
  ],
}

const DEALS = ['lead', 'qualified', 'won'].flatMap((stage) =>
  [1, 2].map((n) => ({
    id: `d-${stage}-${n}`,
    name: `${stage} deal ${n}`,
    amount: `${n * 100}.00`,
    stage,
    position: n * 1024,
  })),
)

const VISITS = [
  {
    id: 'v1',
    title: 'Site visit',
    starts_at: '2026-03-10T08:00:00.000Z',
    ends_at: '2026-03-10T09:00:00.000Z',
  },
  {
    id: 'v2',
    title: 'Trade fair',
    starts_at: '2026-03-17T08:00:00.000Z',
    ends_at: '2026-03-19T16:00:00.000Z',
  },
  { id: 'v3', title: 'Call back', starts_at: '2026-03-20T12:00:00.000Z', ends_at: null },
]

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': status >= 400 ? 'application/problem+json' : 'application/json' },
  })

const page = (rows: readonly Record<string, unknown>[], url: URL): Response => {
  const size = Number(url.searchParams.get('page[size]') ?? '25')
  return json(200, {
    data: rows.slice(0, size),
    meta: { page: { number: 1, size, total: rows.length, hasMore: rows.length > size } },
  })
}

/** The fake API: session, manifest and the two list routes (moves are not exercised here). */
const fakeFetch: typeof globalThis.fetch = async (input) => {
  const url = new URL(String(input), 'http://app.test')
  switch (url.pathname) {
    case '/api/auth/me':
      return json(200, { actor: { id: 'u1', type: 'user', roles: ['admin'] } })
    case '/.well-known/strutvane.json':
      return json(200, manifest)
    case '/api/deals': {
      const stage = url.searchParams.get('filter[stage][eq]')
      return page(
        DEALS.filter((d) => stage === null || d.stage === stage),
        url,
      )
    }
    case '/api/visits':
      return page(VISITS, url)
    default:
      return json(404, { type: 'about:blank', title: 'Not found', status: 404, code: 'not_found' })
  }
}

/** Render the app at `path` inside Vivid, in `theme`. */
async function renderApp(path: string, theme: 'light' | 'dark'): Promise<RenderedScreen> {
  window.history.replaceState({ svIndex: 0 }, '', path)
  return mount(
    <DesignProvider design={vivid} theme={theme}>
      <StrutvaneApp
        apiUrl="/api"
        appName="Northwind"
        fetch={fakeFetch}
        tenancy={false}
        timeZone="UTC"
        listViews={{ Deal: ['table', 'resource-views.pipeline'] }}
      />
    </DesignProvider>,
  )
}

/** Inline styles on elements that carry a Vivid class (CSP: styles come only from `<style>`). */
const vividInlineStyles = (container: Element): string[] =>
  [...container.querySelectorAll('[style]')]
    .filter((el) => /\bsvv-/.test(el.getAttribute('class') ?? ''))
    .map((el) => el.outerHTML.slice(0, 80))

/**
 * ui 0.6 renders the calendar's `<table>` straight inside the screen section, with no scroll box
 * a design could style, so `checkOverflowDom` reports it under every design, ui's plain one
 * included (vishwajit-vm/strutvane-ui#45). The grid still fits the page: ui gives it
 * `width:100%; table-layout:fixed`, its days clip and Vivid wraps event text. This is the only
 * problem allowed, and only on the calendar; once ui wraps the grid, drop it.
 */
const CALENDAR_TABLE_WITHOUT_SCROLL_BOX = 'a table is not inside a horizontal scroll box'

/** Axe, overflow and inline styles: the bar the reference screens are held to. */
async function expectClean(container: HTMLElement, allowed: readonly string[] = []): Promise<void> {
  expect(await axeViolations(container)).toEqual([])
  expect(checkOverflowDom(container)).toEqual(allowed)
  expect(vividInlineStyles(container)).toEqual([])
}

const part = (container: Element, name: string) =>
  container.querySelector(`[data-sv-part="${name}"]`)

beforeEach(() => {
  // Only the clock is fake (today = Sunday 15 March 2026); timers stay real for the UI.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-03-15T10:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
  window.history.replaceState(null, '', '/')
})

describe('Vivid styles every RFC-0037 part it draws', () => {
  // ui writes a neutral layout for these at zero specificity; Vivid's scoped rules win over it.
  it.each([
    'view-modes',
    'board',
    'board-lane',
    'board-lane-heading',
    'board-lane-count',
    'board-card',
    'board-card-title',
    'board-drop-target',
    'board-empty',
    'view-card-fields',
    'calendar-toolbar',
    'calendar-range',
    'calendar-zone',
    'calendar-grid',
    'calendar-day',
    'calendar-day-number',
    'calendar-event',
    'calendar-event-time',
  ])('has a rule for "%s" under [data-sv-design="vivid"]', (name) => {
    expect(VIVID_STYLESHEET).toContain(`[data-sv-design="vivid"] [data-sv-part="${name}"]`)
  })

  it('marks a lifted card with more than colour, and never dims days of another month', () => {
    const lifted = /\[data-sv-part="board-card"\]\[data-sv-state="lifted"\][^{]*\{([^}]*)\}/.exec(
      VIVID_STYLESHEET,
    )?.[1]
    expect(lifted).toContain('outline:2px solid var(--sv-ring)')
    expect(lifted).toContain('box-shadow:var(--sv-shadow-pop)')
    expect(VIVID_STYLESHEET).toMatch(/\[data-sv-part="board-drop-target"\]\{[^}]*dashed/)
    // ui's neutral layout dims them with opacity, which would take their text under AA.
    expect(VIVID_STYLESHEET).toMatch(
      /\[data-sv-part="calendar-day"\]\[data-sv-outside="true"\]\{opacity:1;color:var\(--sv-fg-muted\)\}/,
    )
  })
})

describe.each(THEMES)('%s theme', (theme) => {
  it('the board: lanes, cards and the current view mode are clean; a lifted card too', async () => {
    const screen = await renderApp('/deals?view=resource-views.pipeline', theme)
    const c = screen.container
    try {
      await waitFor(() => expect(c.textContent).toContain('won deal 2'), { timeout: 4000 })
      expect(c.querySelector(`[data-sv-theme="${theme}"]`)).not.toBeNull()
      expect(c.querySelectorAll('[data-sv-part="board-lane"]')).toHaveLength(3)
      const current = part(c, 'view-modes')?.querySelector('a[aria-current="page"]')
      expect(current?.textContent).toBe('Pipeline')
      await expectClean(c)

      const card = c.querySelector<HTMLElement>('[data-sv-part="board-card"]')
      expect(card).not.toBeNull()
      card?.focus()
      if (card) fireEvent.keyDown(card, { key: ' ', code: 'Space' })
      await waitFor(() => expect(card?.getAttribute('data-sv-state')).toBe('lifted'))
      await expectClean(c)
      if (card) fireEvent.keyDown(card, { key: 'Escape', code: 'Escape' })
      await waitFor(() => expect(card?.getAttribute('data-sv-state')).toBeNull())
    } finally {
      await screen.unmount()
    }
  })

  it('the calendar: month grid, today and events are clean', async () => {
    const screen = await renderApp('/views/visits', theme)
    const c = screen.container
    try {
      await waitFor(() => expect(c.textContent).toContain('Site visit'), { timeout: 4000 })
      expect(part(c, 'calendar-grid')?.getAttribute('data-sv-view')).toBe('month')
      const today = c.querySelector('[data-sv-part="calendar-day"][aria-current="date"]')
      expect(today?.getAttribute('data-sv-date')).toBe('2026-03-15')
      expect(
        c.querySelector('[data-sv-part="calendar-day"][data-sv-outside="true"]'),
      ).not.toBeNull()
      expect(part(c, 'calendar-zone')?.textContent).toContain('UTC')
      await expectClean(c, [CALENDAR_TABLE_WITHOUT_SCROLL_BOX])

      // The week view is the same grid with seven days: just as clean.
      const week = [...(part(c, 'calendar-views')?.querySelectorAll('button') ?? [])].find(
        (b) => b.getAttribute('aria-pressed') === 'false',
      )
      expect(week).toBeDefined()
      if (week) fireEvent.click(week)
      await waitFor(() =>
        expect(part(c, 'calendar-grid')?.getAttribute('data-sv-view')).toBe('week'),
      )
      await expectClean(c, [CALENDAR_TABLE_WITHOUT_SCROLL_BOX])
    } finally {
      await screen.unmount()
    }
  })
})
