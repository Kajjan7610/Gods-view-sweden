/** Card text for a protected area. Pure — no Cesium types. */
import { formatDate, formatNumber, msg, t } from '../../i18n/index.js';
import { KIND, allYear } from './records.js';

export const PROTECTED_NATURE_OVERLAY_SOURCE_ID = 'protected-nature';

const KIND_TITLES = Object.freeze({
  np: msg('NATIONAL PARK · {name}'),
  nr: msg('NATURE RESERVE · {name}'),
  kr: msg('CULTURE RESERVE · {name}'),
  n2k: msg('NATURA 2000 · {name}'),
  ban: msg('ACCESS BAN · {name}'),
});
/** A Natura 2000 area's directive(s), by its designation. */
const DESIGNATIONS = Object.freeze({
  spa: msg('Birds Directive (SPA)'),
  sci: msg('Habitats Directive (SCI)'),
  'spa-sci': msg('Birds and Habitats Directives (SPA/SCI)'),
});
/** An access ban's reason; "other" is told by no line of its own. */
const BAN_REASONS = Object.freeze({
  bird: msg('Bird protection'),
  seal: msg('Seal protection'),
  birdSeal: msg('Bird and seal protection'),
});
const DAY_MONTH = Object.freeze({
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

const CARD_BASE = Object.freeze({
  selected: true,
  priority: Number.MAX_SAFE_INTEGER,
  gapPx: 15,
  verticalOnly: true,
  placement: 'above',
});

/**
 * The most an area the snapshot keeps as 0 ha can be: the national parks'
 * and reserves' hectares are kept whole, the Natura 2000 areas' and bans'
 * to a tenth below 10 ha (scripts/build-protected-nature.mjs).
 */
const ROUNDED_TO_ZERO_BELOW = Object.freeze({ n2k: 0.05, ban: 0.05 });
const roundedToZeroBelow = (kind) => ROUNDED_TO_ZERO_BELOW[kind] ?? 0.5;

/**
 * An area in hectares as the register gives it, "38,441 ha", at every size,
 * on its map card and its Context card alike; one the snapshot rounded to
 * 0 as "under 0.5 ha" (whole hectares) or "under 0.05 ha" (tenths), never
 * "0 ha".
 * @param {number} hectares The snapshot's `h`.
 * @param {string} [kind] The snapshot's `t`; whole hectares when not given.
 */
export function areaText(hectares, kind) {
  if (!Number.isFinite(hectares)) return '';
  const least = roundedToZeroBelow(kind);
  if (hectares < least)
    return t('under {area} ha', { area: formatNumber(least) });
  return t('{area} ha', { area: formatNumber(hectares) });
}

/**
 * An area's hectares for its Context record: the figure, or, for one the
 * snapshot rounded to 0, the same words as its map card; null without one.
 */
export function areaFact(area) {
  if (!Number.isFinite(area?.h)) return null;
  return area.h < roundedToZeroBelow(area.t)
    ? areaText(area.h, area.t)
    : area.h;
}

/**
 * An access ban's period, "No entry 1 April – 31 July" in the reader's
 * language, or '' when the register gave none.
 * @param {number[]|undefined} period [fromDay, fromMonth, toDay, toMonth].
 */
export function banPeriodText(period) {
  if (!Array.isArray(period) || period.length !== 4) return '';
  if (allYear(period)) return t('No entry all year');
  const dayMonth = (day, month) =>
    formatDate(Date.UTC(2001, month - 1, day), DAY_MONTH);
  return t('No entry {from} – {to}', {
    from: dayMonth(period[0], period[1]),
    to: dayMonth(period[2], period[3]),
  });
}

/** The lines under a card's title that tell the kind of area apart. */
function kindDetails(area) {
  if (area.t === 'ban')
    return [
      area.k,
      [BAN_REASONS[area.s] ? t(BAN_REASONS[area.s]) : '', banPeriodText(area.p)]
        .filter(Boolean)
        .join(' · '),
      areaText(area.h, area.t),
    ];
  if (area.t === 'n2k')
    return [
      area.k,
      [
        areaText(area.h, area.t),
        Number.isFinite(area.y)
          ? t('in Natura 2000 since {year}', { year: area.y })
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
      [DESIGNATIONS[area.d] ? t(DESIGNATIONS[area.d]) : '', area.i]
        .filter(Boolean)
        .join(' · '),
    ];
  return [
    area.k,
    [
      areaText(area.h, area.t),
      Number.isFinite(area.y)
        ? t('protected since {year}', { year: area.y })
        : '',
    ]
      .filter(Boolean)
      .join(' · '),
  ];
}

/**
 * Card for one area; a linked card opens it in Skyddad natur.
 * @param {object} area A snapshot area.
 * @param {{linkable?: boolean}} [options]
 */
export function buildAreaCard(area, { linkable = false } = {}) {
  const details = [
    ...kindDetails(area),
    // Named by no gesture: a card is clicked with a mouse, tapped on a phone.
    ...(linkable ? [t('Open in Skyddad natur ↗')] : []),
    t('Source: Naturvårdsverket'),
  ].filter(Boolean);
  const title = t(KIND_TITLES[area.t] ?? KIND_TITLES.nr, { name: area.n });
  return {
    ...CARD_BASE,
    id: `protected-nature-card:${area.i}`,
    // Interactive only so a click on the card is told from one on the ground.
    interactive: true,
    ...(linkable
      ? {
          accessibilityLabel: t('Open {name} in Skyddad natur', {
            name: area.n,
          }),
        }
      : {}),
    title,
    details,
    accent: KIND[area.t]?.color ?? KIND.nr.color,
  };
}
