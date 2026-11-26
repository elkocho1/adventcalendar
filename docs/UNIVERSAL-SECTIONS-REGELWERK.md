# Universal Sections (wd-) — rulebook

Read this before building any section that must run **unchanged in any Shopify
theme** (Dawn, Horizon, third-party themes), i.e. whenever Michael says
"Universal Section", "läuft in jedem Theme", "theme-unabhängig" or wants a
section for the reusable wd- catalogue. For normal theme work (code that lives
in one client theme) use `liquid-section-patterns.md` and the theme's
conventions file instead.

Origin: analysis of 27 Section Store sections (ss-) on Dawn 16.2.0,
23.11.2026 (`UNIVERSAL-SECTIONS-ANALYSE.md` in the "Fresh Dawn mit SS Sektions"
folder). Section Store code is copyrighted: take patterns only, never code.

Decisions by Michael (23.11.2026):
1. Editor labels and default texts in **German**, hardcoded in the schema.
2. One shared file **`assets/wd-cart.js`** is allowed for all sections with
   add-to-cart (exception to "one asset file per section").
3. Breakpoints **750 / 990 px as container-query thresholds**, not media queries.
4. Mandatory test themes: **Dawn and Horizon**, plus a third theme with a 16 px
   root font size. Michael tests and confirms in a client theme. Measured in shop
   ihjghn-26 (23.11.2026): every Dawn theme has a 10 px root (62.5 %), every
   Horizon theme 16 px; there is no theme on another base. Test set:
   "Fresh Dawn" (Dawn 16.2.0, ID 193524040004), "Fresh Horizon " (Horizon 4.5.0,
   ID 193523974468) and, as the third, "theme-export-ihjghn-26-myshopify-com-horizon"
   (Horizon 2.1.6, 16 px, ID 189067985220) for an older Horizon generation.
   Never push to `wedowebsites/…` themes (GitHub-connected; `wedowebsites/main` is live).
5. **No Swiper.** Sliders are built with CSS `scroll-snap`. A pinned local
   library file only if a section provably needs it.

---

## Why ss-sections run everywhere (keep) and where they fail (fix)

| ss strength — keep | ss weakness — fix |
|---|---|
| No theme classes, snippets, locale keys or theme JS | `rem` units assume Dawn's 62.5 % root (1rem = 10 px); 1.6× too big in 16 px themes |
| Every class carries the section/block id → no collisions | Up to 900 lines of inline CSS per instance, never cached |
| Colours, fonts, spacing, buttons fully from settings | Up to 174 settings per section (theme check limit 40) |
| Local resets neutralise theme typography | Swiper 8/9/11 from CDN overwrite each other, `.lazy`/`.swiper` CSS leaks site-wide |
| Adapter lists for cart drawers of known themes, `/cart` fallback | Editor re-init without sectionId filter stacks listeners (accordions open+close at once) |
| | No `aria-expanded`, no `prefers-reduced-motion` anywhere; divs as buttons |
| | PDP "snippet sections" disappear when theme selectors don't match |

---

## R1 · File set and naming

```
sections/wd-<name>.liquid   markup, schema, only setting-dependent values inline
assets/wd-<name>.css        static CSS (loaded once, cached)
assets/wd-<name>.js         only if behaviour is needed, as a custom element
assets/wd-cart.js           shared cart bridge, only for sections with add-to-cart (R10)
```

- Load at the top of the section:
  `{{ 'wd-<name>.css' | asset_url | stylesheet_tag }}` and
  `<script src="{{ 'wd-<name>.js' | asset_url }}" defer="defer"></script>`.
- No snippets, no locale files, no theme snippets, nothing in `theme.liquid`.
  The file set must install into any theme with
  `shopify theme push --only sections/wd-<name>.liquid --only assets/wd-<name>.css …`.

## R2 · Scoping

- Root: `<wd-<name> class="wd-<name>" id="wd-<name>-{{ section.id }}" data-section-id="{{ section.id }}">`
  (an unknown custom element is valid HTML without JS).
- All classes `wd-<name>__…` (BEM). The prefix is unique, so static CSS needs
  no section id; per-instance differences come from CSS variables (R3).
- Forbidden: any selector not under `.wd-<name>` (`body`, `html`, `:root`, `*`,
  `details`, `img`, `h2`, `.lazy`, `.swiper`, `.hidden`, `.page-width` …),
  theme classes in markup, unprefixed `@keyframes` (always `wd-<name>-…`).
- Every id (`aria-controls`, `label for`, SVG `clipPath`/gradients) is built
  from `{{ section.id }}` (+ `{{ block.id }}` in blocks). Never `product.id` alone.

## R3 · Setting values as CSS variables

- Output setting values as custom properties in the root `style` attribute
  (`--wd-pt: 40px; --wd-text: #121212;`); static CSS reads them with fallbacks
  (`padding-top: var(--wd-pt, 40px)`).
- `{%- style -%}` only for what cannot be a variable (e.g. `font_face`), scoped
  to `#wd-<name>-{{ section.id }}`. Budget: **≤ ~30 lines inline CSS per instance.**
- No `<style>` inside block loops; block values go as variables on the block
  element (`style="--wd-item-bg: …"`).

## R4 · Units, breakpoints, width

- **No `rem`** for layout or spacing. Settings in `px`; CSS uses `px`, `%`,
  `em`, `clamp()`, `vw`, `cqi`.
- **Container queries at 750 and 990 px** (decision 3):

  ```css
  .wd-<name> { container: wd-<name> / inline-size; }
  @container wd-<name> (min-width: 750px) { .wd-<name>__inner { … } }
  @container wd-<name> (min-width: 990px) { .wd-<name>__grid { … } }
  ```

  Container queries only style **descendants**. Anything that changes with the
  breakpoint (padding, grid) lives on `__inner` or deeper, never on the root.
  Media queries only for `sizes` attributes and `prefers-reduced-motion`.
- Mobile values: either a separate `_mobile` setting or the fixed formula
  `calc(var(--wd-pt) * 0.75)` below 750 px, consistently per section and named
  in the setting's `info`.
- Width as select `page | full | custom`:
  `page = var(--wd-page-width, var(--page-width, 1200px))`. **Every theme
  variable gets a hard fallback.** Side gutter `clamp(16px, 4vw, 48px)`.

## R5 · Typography

- Max **two font roles** per section: heading and text. Each: select
  `theme | custom` + `font_picker` (`visible_if` only for custom).
- `theme`: set no `font-family`, inherit on purpose. `custom`: output
  `font_face` **only then**, set `--wd-font-heading: {{ f.family }}, {{ f.fallback_families }}`
  plus weight/style from the font object.
- Local reset: `.wd-<name> :is(h1,h2,h3,h4,p,ul,ol,figure,blockquote) { margin: 0; }`;
  with custom font additionally `letter-spacing: normal; text-transform: none`
  so theme h1/h2 rules don't leak in.
- **Heading level as select** (`h2` default, `h3`, `h4`, `p`). `h1` only in hero
  sections and only as an explicit choice, never the default.
- Font sizes as px range desktop/mobile or a S/M/L/XL select mapped to `clamp()`.

## R6 · Colours

- `color` settings with sensible defaults, `color_background` for gradients.
  **No `color_scheme`** (requires a `color_scheme_group` in the theme settings →
  not portable).
- Empty colour = inherit from theme: `color: var(--wd-text, inherit)`,
  `background: var(--wd-bg, transparent)`; only output the variable when the
  setting is not blank. (Verify on first use that a colour can be cleared in
  the editor; otherwise add a checkbox "Theme-Farben verwenden".)
- No hardcoded colours except neutral placeholders. Icons use `currentColor`.
  Compute default contrast (text 4.5:1, UI 3:1).
- **At most 7 colour pickers per section.** Derive every dependent colour in
  Liquid instead of adding a picker:
  - text on a coloured surface = whichever of two base colours has more
    contrast: `assign k_a = c_surface | color_contrast: c_dark` /
    `… | color_contrast: c_light`, pick the higher one (`color_contrast`
    measures the real WCAG ratio, `color_brightness` only approximates it);
  - surfaces, muted text and borders via `color_mix` (`c_a | color_mix: c_b, 90`
    = 90 % of the first colour);
  - optional accent text (e.g. a label) only if `color_contrast` ≥ 4.5,
    otherwise fall back to the normal text colour.
  Output the results as `--wd-<short>-*` variables on the root; the static CSS
  contains no colour values. Check every formula against its intended use and
  adjust the mix where the contrast is too low (state the change).
- The delivery lists **every text/surface pair** with its ratio and minimum
  (4.5:1 text, 3:1 numbers ≥ 24 px and UI), for the defaults and for at least
  two deviating colour sets (e.g. a light and a dark accent), incl. text on
  patterns/overlays. Compute them with a script that mirrors the Liquid logic.

## R7 · JavaScript

- Custom element in `assets/wd-<name>.js`, guarded by
  `if (!customElements.get('wd-<name>'))`. Set up in `connectedCallback`,
  clean up in `disconnectedCallback` (listeners via one `AbortController`,
  `clearInterval`, `observer.disconnect()`).
- This replaces `shopify:section:load/unload`: when the editor re-renders a
  section, the old element disconnects and the new one connects and upgrades
  automatically. **No global `initX()` functions, no section:load listeners.**
- Editor events only for block navigation: `shopify:block:select`/`deselect`
  (open slide/tab/accordion), always filtered by
  `event.detail.sectionId === this.dataset.sectionId`, behind
  `window.Shopify?.designMode`.
- No globals except the element name, no `setTimeout` as init, no `console.log`.
- Data to JS via `data-*` or `<script type="application/json">` with `| json`.
  Never Liquid inside JS strings.
- Timers/animations only while visible (IntersectionObserver) and off under
  `prefers-reduced-motion`.

## R8 · No third-party libraries by default

| Need | Build with |
|---|---|
| Slider / carousel | CSS `scroll-snap` + small custom element for arrows/dots (pattern below) |
| Lazy loading | `loading="lazy"` via `image_tag`; iframes `loading="lazy"` or click-to-load |
| Accordion | `<details>`/`<summary>` (+ optional `grid-template-rows: 0fr/1fr` animation) |
| Modal | `<dialog>` + `showModal()` (focus trap and Escape built in) |
| Tabs | `<button role="tab">` + `aria-selected` + arrow keys |

A library is allowed only when a section provably needs it (decision 5): pinned
version in the file name (`assets/wd-vendor-<lib>-<x.y.z>.js`), loaded once
via a promise, preferably as ES module without a global, never from a CDN.
State the reason in the delivery.

### Scroll-snap slider pattern

```css
.wd-<name>__track {
  --wd-per-view: 1.2;
  --wd-gap: 16px;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: calc((100% - (var(--wd-per-view) - 1) * var(--wd-gap)) / var(--wd-per-view));
  gap: var(--wd-gap);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}
.wd-<name>__track::-webkit-scrollbar { display: none; }
.wd-<name>__slide { scroll-snap-align: start; min-width: 0; }
@container wd-<name> (min-width: 750px) { .wd-<name>__track { --wd-per-view: var(--wd-per-view-desktop, 3); } }
```

```js
// inside connectedCallback
const track = this.querySelector('.wd-<name>__track');
const prev = this.querySelector('[data-wd-prev]');
const next = this.querySelector('[data-wd-next]');
const { signal } = this.abort;
const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = (dir) => track.scrollBy({ left: dir * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
prev?.addEventListener('click', () => page(-1), { signal });
next?.addEventListener('click', () => page(1), { signal });
const update = () => {
  const max = track.scrollWidth - track.clientWidth - 1;
  if (prev) prev.disabled = track.scrollLeft <= 0;
  if (next) next.disabled = track.scrollLeft >= max;
};
let frame;
track.addEventListener('scroll', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); }, { passive: true, signal });
update();
```

- Track: `role="region"`, `aria-label` (German setting text), `tabindex="0"` →
  arrow keys scroll natively. Arrows are `<button type="button">` with
  `aria-label`; hidden when everything fits.
- `shopify:block:select` → `track.scrollTo({ left: slide.offsetLeft - track.offsetLeft })`
  (not `scrollIntoView`, which also scrolls the page vertically).
- Without JS the track still scrolls by swipe/trackpad.

## R9 · Images and media

- Only `image_url` + `image_tag` with `widths` matching the real display size
  and `sizes` matching the layout. Never `img_url`, never
  `<img src="{{ x | image_url }}">` without width.
- `loading: 'lazy'`, except `section.index <= 2` → `loading: 'eager'` +
  `fetchpriority: 'high'` on the first image.
- Separate mobile image via `<picture>` + `<source media>`, not two `<img>`
  with `display:none` (both would download).
- `alt` from `image.alt`, else a setting or the title; decorative `alt=""`.
  `placeholder_svg_tag` only under `request.design_mode`.
- Video: `video_tag`/`<video>` with `poster`, no fixed `sources[1]` index.
  YouTube via `youtube-nocookie.com`; iframes need `title`; autoplay only muted
  and with a pause control.

## R10 · Cart and product page

**`assets/wd-cart.js`** (shared, decision 2) exposes `window.WD.cart.add(items, options)`:
1. `fetch(window.Shopify.routes.root + 'cart/add.js')` with `sections` taken
   from the theme if it offers them (Dawn: `getSectionsToRender()` on
   `cart-drawer`/`cart-notification`), otherwise without.
2. Hand the response to **exactly one** matching adapter. Dawn:
   `renderContents()` and, if present, `publish(PUB_SUB_EVENTS.cartUpdate, …)`.
   Horizon and other themes: only with event names **verified in that theme's
   code**, never copied from lists.
3. Always dispatch `wd:cart:added` (detail: items, response) on `document`.
4. Otherwise redirect to `Shopify.routes.root + 'cart'`.
- Section option "Nach dem Hinzufügen": Drawer öffnen / Seite neu laden /
  Zum Warenkorb (for themes without adapter).
- Build `wd-cart.js` together with the first section that needs it; record
  every verified adapter (theme, version, event names) in a comment block at
  the top of the file.

**Add-ons on the PDP:** prefer adding fields to the theme's existing product
form: find `form[action$="/cart/add"]` inside the product container (covers
Markets paths like `/de/cart/add`), clone the inputs per form, check
availability. Test before first use that Shopify accepts `id` + `items[]` in
the same request.

**Inserting into the product info** (snippet-section pattern):
1. A manual anchor `<div data-wd-anchor="<name>">` (via the theme's Custom
   Liquid block) wins.
2. A selector list is the fallback.
3. No match → the section **stays where it was placed** (visible, no error).
- Before inserting, remove an already moved copy of the same section id
  (editor re-render). Run the move in `connectedCallback` so it works in the
  editor without saving.
- `enabled_on: { "templates": ["product"] }` for every section that needs the
  global `product`.

## R11 · Texts and translation

- Customer-facing texts (button texts, "Ausverkauft", error messages, aria
  labels of arrows/close) are `text` settings in a "Texte" group with **German
  defaults**. Section settings are translatable with Translate & Adapt and stay
  portable. Above 40 settings they move into a texts block (R12).
- **No `| t` on theme keys** (not present in every theme; a missing key prints
  "Translation missing" and `| default` does not catch it). No own locale keys.
- Derive aria texts from visible text (`aria-labelledby`) where possible.
- SVG icons `aria-hidden="true" focusable="false"`, no `<title>`.

## R12 · Schema

- Strict JSON (no trailing commas — Shopify tolerates them, scripts don't).
- `"name": "WD · <Name>"`, labels/info/defaults in German, `tag` and `class` set.
- **≤ 40 settings per section and per block** (theme check
  `ExcessiveSettingsCount`): spacing as a select scale (Keine/S/M/L/XL)
  instead of a range per element, max two font roles, an "Erweitert" checkbox
  + `visible_if` for the rest. The check counts only entries with an `id`
  (`header`/`paragraph` are free).
- **Still above 40:** move the fixed texts (R11) into a block "Texte (…)" with
  `"limit": 1`, placed **first** in the preset (raise `max_blocks` by one, give
  the content block type its own `limit`). Each text field carries its German
  text as `default` (visible in the editor, translatable with Translate &
  Adapt). Liquid reads them with a fallback for a missing block or an emptied
  field: `assign t_copy = tb.text_copy | default: 'Kopieren'`. Fallback and
  schema default must be identical: copy them with a script and compare them
  after every change; a render without the block must give the same HTML.
  Loops over `section.blocks` filter by `block.type`. In the editor, render a
  hidden anchor with the block's `shopify_attributes` so selecting the block
  can open the section's UI.
- Header order: Inhalt → Layout → Typografie → Farben → Abstände → Erweitert.
- `disabled_on: { "groups": ["header", "footer"] }` by default, `enabled_on`
  when the section depends on a template. Set `max_blocks` and `limit`.
- 1–2 presets with realistic German content and filled blocks; no empty
  blocks, no placeholder videos.
- `block.shopify_attributes` on every block wrapper. Editor hints only via
  `request.design_mode`.

## R13 · Accessibility (mandatory)

- Interactive = `<button type="button">` or `<a href>`, never div/p/img with a
  click handler. Empty URL → don't render the button (never `href=""`).
- States via `aria-expanded` / `aria-controls` / `aria-selected`; keyboard:
  Enter/Space, arrow keys for tabs and sliders.
- Own visible focus: `.wd-<name> :focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }`.
  `outline: none` is forbidden.
- `@media (prefers-reduced-motion: reduce)` turns off animation, autoplay,
  counters and smooth scrolling.
- No block elements inside `<a>`/`<button>` (use `<span>`). Content readable
  without JS (`<details>` instead of `display:none`).
- Touch targets ≥ 44 × 44 px.

## R14 · Performance budget

- Inline CSS ≤ ~30 lines per instance; JS only for behaviour, always `defer`,
  no CDN, no parser-blocking scripts.
- No listeners on `window`/`document` without the `AbortController`; scroll
  logic via IntersectionObserver or rAF-throttled.
- `font_face` only for custom fonts. Icon sets: render only the chosen icon
  (`case` on the setting), not 35 captures per render.
- **No `!important`.** Win against theme rules with the root class
  (`.wd-x :is(...)` = 0,1,1). Avoid empty decorative divs (Dawn hides
  `div:empty`); use `::before`/`::after` or `<span>`. Only exception: the
  reduced-motion block may use `!important`.
- Themes set link, button and hover colours partly with high specificity
  (Horizon: `p a:hover` rules reach 0,3,2). Weight your own interaction colours
  (link, hover, focus) deliberately higher with an own class on the element
  plus the state, e.g. `.wd-x .wd-x__link.wd-x__link:hover` (0,4,0), instead of
  `!important`, and check the hover state in every test theme.

## R15 · Security

- Liquid → JS only via `| json`; attributes via `| escape`; in JS `textContent`,
  never `innerHTML` with server or setting data; `target="_blank"` always with
  `rel="noopener"`.

## R16 · Allowed theme touchpoints

Universal Sections are a deliberate exception to "reuse what the theme has".
Only these touchpoints are allowed, each with a fallback:

| Touchpoint | Fallback |
|---|---|
| `var(--page-width)` for width "page" | `1200px` |
| inherited font (option "Theme-Schrift") | custom font selectable |
| inherited text/background colour when the setting is empty | `inherit` / `transparent` |
| theme cart API (only through `wd-cart.js`) | `wd:cart:added` event + redirect to `/cart` |
| product form and insert anchor (PDP) | manual anchor, otherwise the section stays in place |

Theme classes, snippets, locale keys and theme JS functions are off limits.

## R17 · Definition of done

1. `shopify theme check` on the wd- files: 0 errors, 0 warnings; schema
   verified with `JSON.parse`.
2. Two instances of the section on one page: no interference, no duplicate ids,
   scripts loaded once.
3. Editor: add, remove, reorder, change settings without saving, select blocks —
   everything works without reload.
4. Without JS: content fully readable.
5. **Dawn and Horizon** (mandatory) plus the 16 px third theme (decision 4):
   same look at 390 / 768 / 1024 / 1440 / 1920 px, measured headless. Then hand over to Michael for the client-theme
   test; the section counts as released only after his confirmation.
6. Keyboard only: everything reachable, focus visible; `prefers-reduced-motion`
   checked; default contrast computed.
7. Lighthouse on a test page: no new performance or accessibility findings
   compared to the page without the section.
8. Cart sections: add-to-cart in Dawn and Horizon, drawer or fallback checked,
   Markets subfolder (`/de/…`) checked.

---

## Skeleton (example "wd-example")

`sections/wd-example.liquid`

```liquid
{{ 'wd-example.css' | asset_url | stylesheet_tag }}
<script src="{{ 'wd-example.js' | asset_url }}" defer="defer"></script>

{%- liquid
  assign s = section.settings
  assign heading_tag = s.heading_tag | default: 'h2'
-%}

{%- if s.heading_font_mode == 'custom' -%}
  {%- style -%}
    {{ s.heading_font | font_face: font_display: 'swap' }}
  {%- endstyle -%}
{%- endif -%}

<wd-example
  class="wd-example"
  id="wd-example-{{ section.id }}"
  data-section-id="{{ section.id }}"
  style="
    --wd-pt: {{ s.padding_top }}px;
    --wd-pb: {{ s.padding_bottom }}px;
    {%- if s.color_text != blank %} --wd-text: {{ s.color_text }};{% endif -%}
    {%- if s.color_bg != blank %} --wd-bg: {{ s.color_bg }};{% endif -%}
    {%- if s.heading_font_mode == 'custom' %} --wd-font-heading: {{ s.heading_font.family }}, {{ s.heading_font.fallback_families }};{% endif -%}
  "
>
  <div class="wd-example__inner">
    {%- if s.heading != blank -%}
      <{{ heading_tag }} class="wd-example__heading">{{ s.heading | escape }}</{{ heading_tag }}>
    {%- endif -%}

    {%- for block in section.blocks -%}
      <details class="wd-example__item" {{ block.shopify_attributes }}>
        <summary class="wd-example__question">{{ block.settings.question | escape }}</summary>
        <div class="wd-example__answer">{{ block.settings.answer }}</div>
      </details>
    {%- endfor -%}
  </div>
</wd-example>

{% schema %}
{
  "name": "WD · Beispiel",
  "tag": "section",
  "class": "wd-section",
  "disabled_on": { "groups": ["header", "footer"] },
  "max_blocks": 20,
  "settings": [
    { "type": "header", "content": "Inhalt" },
    { "type": "text", "id": "heading", "label": "Überschrift", "default": "Häufige Fragen" },
    {
      "type": "select", "id": "heading_tag", "label": "Überschrift-Ebene", "default": "h2",
      "options": [
        { "value": "h2", "label": "H2" }, { "value": "h3", "label": "H3" },
        { "value": "h4", "label": "H4" }, { "value": "p", "label": "Absatz" }
      ]
    },
    { "type": "header", "content": "Typografie" },
    {
      "type": "select", "id": "heading_font_mode", "label": "Schrift Überschrift", "default": "theme",
      "options": [ { "value": "theme", "label": "Theme-Schrift" }, { "value": "custom", "label": "Eigene Schrift" } ]
    },
    { "type": "font_picker", "id": "heading_font", "label": "Eigene Schrift", "default": "assistant_n4", "visible_if": "{{ section.settings.heading_font_mode == 'custom' }}" },
    { "type": "header", "content": "Farben" },
    { "type": "color", "id": "color_text", "label": "Text (leer = Theme)" },
    { "type": "color", "id": "color_bg", "label": "Hintergrund (leer = transparent)" },
    { "type": "header", "content": "Abstände" },
    { "type": "range", "id": "padding_top", "label": "Abstand oben", "min": 0, "max": 120, "step": 4, "unit": "px", "default": 40 },
    { "type": "range", "id": "padding_bottom", "label": "Abstand unten", "min": 0, "max": 120, "step": 4, "unit": "px", "default": 40 }
  ],
  "blocks": [
    {
      "type": "item", "name": "Frage",
      "settings": [
        { "type": "text", "id": "question", "label": "Frage", "default": "Wie lange dauert der Versand?" },
        { "type": "richtext", "id": "answer", "label": "Antwort", "default": "<p>In der Regel 2–4 Werktage.</p>" }
      ]
    }
  ],
  "presets": [
    { "name": "WD · Beispiel", "blocks": [ { "type": "item" }, { "type": "item" }, { "type": "item" } ] }
  ]
}
{% endschema %}
```

`assets/wd-example.css`

```css
.wd-example {
  display: block;
  container: wd-example / inline-size;
  color: var(--wd-text, inherit);
  background: var(--wd-bg, transparent);
}
.wd-example *,
.wd-example *::before,
.wd-example *::after { box-sizing: border-box; }
.wd-example :is(h1, h2, h3, h4, p, ul, ol) { margin: 0; }

.wd-example__inner {
  max-width: var(--wd-page-width, var(--page-width, 1200px));
  margin-inline: auto;
  padding: calc(var(--wd-pt, 40px) * 0.75) clamp(16px, 4vw, 48px) calc(var(--wd-pb, 40px) * 0.75);
}
@container wd-example (min-width: 750px) {
  .wd-example__inner { padding-block: var(--wd-pt, 40px) var(--wd-pb, 40px); }
}

.wd-example__heading {
  font-family: var(--wd-font-heading, inherit);
  font-size: clamp(24px, 3cqi + 12px, 40px);
  line-height: 1.2;
  margin-bottom: 24px;
}
.wd-example__question { cursor: pointer; padding: 16px 0; min-height: 44px; }
.wd-example :focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
  .wd-example *, .wd-example *::before, .wd-example *::after {
    animation: none !important;
    transition: none !important;
  }
}
```

`assets/wd-example.js` (only when behaviour is needed — here: open the selected block in the editor)

```js
if (!customElements.get('wd-example')) {
  class WdExample extends HTMLElement {
    connectedCallback() {
      this.abort = new AbortController();
      if (window.Shopify?.designMode) {
        document.addEventListener('shopify:block:select', (event) => {
          if (event.detail.sectionId !== this.dataset.sectionId) return;
          const item = event.target.closest('details');
          if (item && this.contains(item)) item.open = true;
        }, { signal: this.abort.signal });
      }
    }

    disconnectedCallback() {
      this.abort?.abort();
    }
  }
  customElements.define('wd-example', WdExample);
}
```

## Delivery checklist (in addition to SKILL.md)

- [ ] File set per R1, nothing outside it; `wd-cart.js` only for cart sections.
- [ ] No `rem`, no media queries for layout, container thresholds 750/990.
- [ ] ≤ 40 settings per section/block, German labels, strict JSON; if needed
      texts block per R12, defaults = Liquid fallback.
- [ ] ≤ 7 colour pickers, dependent colours derived (R6), contrast pairs
      listed for defaults and two deviating sets.
- [ ] No library; if one is unavoidable: pinned local file + reason stated.
- [ ] R13 accessibility points checked, R17 tests in Dawn + Horizon done.
- [ ] Delivery names the files, the theme touchpoints used (R16) and asks
      Michael for the client-theme confirmation.
