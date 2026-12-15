// Renders content/site.json into static HTML strings at build (and dev) time,
// so the page is complete without JavaScript. Pop-up content is rendered as
// <article id="slug"> blocks at the end of <main>; modal.js reuses them.

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const split = (s) => s.split(' · ').map((x) => x.trim()).filter(Boolean);
const isMissing = (href) => !href || href.includes('CONTENT NEEDED');
const isExternal = (href) => /^https?:/.test(href);

const NEW_TAB = '<span class="sr-only"> (opens in new tab)</span>';
const ARROW_OUT = '<span class="btn__icon" aria-hidden="true">↗</span>';
const ARROW = '<span class="btn__icon" aria-hidden="true">→</span>';

const POPUP_HASH = /^#(vtec|mindful-odyssey|slumbering|ds-in-the-making|petite|gesture-game|research)$/;

function button({ label, href, primary = false, large = false, attrs = '' }) {
  if (isMissing(href)) return '';
  const popup = href.match(POPUP_HASH);
  if (popup && !attrs.includes('data-popup')) attrs += ` aria-haspopup="dialog" data-popup="${popup[1]}"`;
  const ext = isExternal(href);
  const cls = ['btn', primary ? 'btn--primary' : 'btn--secondary', large ? 'btn--large' : ''].filter(Boolean).join(' ');
  const target = ext ? ' target="_blank" rel="noopener"' : '';
  const icon = ext ? ARROW_OUT + NEW_TAB : href.startsWith('#') ? ARROW : '';
  return `<a class="${cls}" href="${esc(href)}"${target}${attrs}>${esc(label)}${icon}</a>`;
}

// "01 / ABOUT" → red tick, red index, name
function label(text) {
  const [index, ...rest] = String(text).split(' / ');
  const inner = rest.length ? `<span class="section-label__index">${esc(index)}</span> / ${esc(rest.join(' / '))}` : esc(index);
  return `<p class="section-label"><span class="section-label__tick" aria-hidden="true"></span><span>${inner}</span></p>`;
}

// Wireframe column hairlines behind a section (decoration only)
const VGRID = `<div class="vgrid" aria-hidden="true">${'<span></span>'.repeat(6)}</div>`;

// Wraps one phrase of an approved heading in the red italic accent, if present
const accent = (text, phrase) => {
  const t = esc(text), p = esc(phrase);
  return t.includes(p) ? t.replace(p, `<span class="em-accent">${p}</span>`) : t;
};

// Crosshair corners for ImageFrame
const CORNERS = ['tl', 'tr', 'bl', 'br'].map((c) => `<span class="xh xh--${c}" aria-hidden="true"></span>`).join('');

function picture(images, id, { alt = '', sizes = '100vw', eager = false } = {}) {
  const m = images[id];
  if (!m) throw new Error(`Unknown image id "${id}" in site.json — add it to scripts/images.js, then run npm run images`);
  const srcset = (ext) => m.widths.map((w) => `img/${id}-${w}.${ext} ${w}w`).join(', ');
  const fallback = m.widths.includes(960) ? 960 : m.widths[m.widths.length - 1];
  const loading = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  return `<picture><source type="image/webp" srcset="${srcset('webp')}" sizes="${sizes}"><img src="img/${id}-${fallback}.${m.ext}" srcset="${srcset(m.ext)}" sizes="${sizes}" alt="${esc(alt)}" width="${m.width}" height="${m.height}" ${loading} decoding="async"${m.pixelated ? ' class="is-pixelated"' : ''}></picture>`;
}

function frame(images, img, opts = {}) {
  const { annotation, cls = '' } = opts;
  if (!img.id) {
    // Dev placeholder; its CONTENT NEEDED text makes the production check fail
    return `<figure class="frame frame--missing ${cls}" style="--ar: 4 / 3"><div class="frame__missing"><span class="mono">${esc(img.needed)}</span><span class="frame__missing-alt">${esc(img.alt)}</span></div>${CORNERS}</figure>`;
  }
  const m = images[img.id];
  const note = annotation ? `<span class="frame__note mono" aria-hidden="true"><span class="frame__line"></span>${esc(annotation)}</span>` : '';
  return `<figure class="frame ${cls}" style="--ar: ${m.width} / ${m.height}" data-alt="${esc(img.alt)}">${picture(images, img.id, { alt: img.alt, ...opts })}${CORNERS}${note}</figure>`;
}

// Wireframe geometry (GridDecor): hairlines, circles, ticks, one red dot. No text.
const DECOR = {
  sphere: () => {
    const merid = [0.18, 0.42, 0.66, 0.88].map((k) => `<ellipse cx="300" cy="300" rx="${250 * k}" ry="250" />`).join('');
    const lats = [-0.66, -0.36, 0, 0.36, 0.66]
      .map((y) => { const r = 250 * Math.sqrt(1 - y * y); return `<ellipse cx="300" cy="${300 + y * 250}" rx="${r.toFixed(1)}" ry="${(r * 0.16).toFixed(1)}" />`; })
      .join('');
    return `<circle cx="300" cy="300" r="250" />${merid}${lats}
      <line x1="300" y1="20" x2="300" y2="580" class="decor__faint" />
      <ellipse cx="300" cy="300" rx="290" ry="70" transform="rotate(-18 300 300)" class="decor__accent" />
      <circle cx="562" cy="215" r="5" class="decor__dot" />`;
  },
  target: () => {
    const ticks = Array.from({ length: 72 }, (_, i) => i * 5)
      .map((a) => {
        const r1 = a % 30 === 0 ? 256 : 268, t = (a * Math.PI) / 180;
        const x = (r) => (300 + r * Math.cos(t)).toFixed(1), y = (r) => (300 + r * Math.sin(t)).toFixed(1);
        return `<line class="decor__tick" x1="${x(r1)}" y1="${y(r1)}" x2="${x(280)}" y2="${y(280)}" />`;
      })
      .join('');
    return `<circle cx="300" cy="300" r="280" /><circle cx="300" cy="300" r="180" class="decor__faint" /><circle cx="300" cy="300" r="60" />${ticks}
      <line x1="0" y1="300" x2="600" y2="300" /><line x1="300" y1="0" x2="300" y2="600" />
      <path d="M300 300 L498 102" class="decor__accent" /><circle cx="498" cy="102" r="5" class="decor__dot" />`;
  },
};

function gridDecor(variant) {
  return `<svg class="decor decor--${variant}" aria-hidden="true" focusable="false" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid meet">${DECOR[variant]()}</svg>`;
}

/* ------------------------------------------------------------------ header */

function header(site) {
  const links = site.nav
    .map((n, i) => `<li><a class="nav__link" href="${n.href}"><span class="nav__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${esc(n.label)}</a></li>`)
    .join('');
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="topbar">
  <div class="container topbar__inner">
    <a class="topbar__mark" href="#top"><span class="topbar__dot" aria-hidden="true"></span>Luong Minh Anh</a>
    <div class="topbar__actions">
      <button class="topbar__theme" type="button" aria-label="Switch to dark theme">
        <svg class="topbar__icon topbar__icon--sun" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
        <svg class="topbar__icon topbar__icon--moon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>
      </button>
      <button class="topbar__menu" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    </div>
    <nav class="nav" id="site-nav" aria-label="Main">
      <button class="nav__close" type="button" aria-label="Close menu"><span aria-hidden="true">✕</span></button>
      <ul class="nav__list">${links}</ul>
      <span class="nav__indicator" aria-hidden="true"></span>
    </nav>
  </div>
</header>`;
}
// ${button({ label: 'Résumé', href: site.links.resume, attrs: ' data-resume' }).replace('btn btn--secondary', 'btn btn--secondary btn--small')}

/* ------------------------------------------------------------------ sections */

function hero(site, images) {
  const h = site.hero;
  // "Luong Minh Anh" → family name, then the given name in the red box
  const [family, ...given] = h.name.split(' ');
  return `<section class="hero" id="top" aria-labelledby="hero-title">
  ${VGRID}
  <div class="container hero__inner">
    <div class="hero__meta">
      <p class="mono hero__item" style="--i:0">${esc(h.label)}</p>
      <p class="mono hero__item" style="--i:1">${esc(h.tagline)}</p>
    </div>
    <h1 class="display display--hero hero__name hero__item" id="hero-title" style="--i:2"><span>${esc(family)}</span> <span><span class="em-box">${esc(given.join(' '))}</span></span></h1>
    <div class="hero__orb hero__item" style="--i:3">
      ${gridDecor('sphere')}
      ${frame(images, h.image, { eager: true, sizes: '(min-width: 1024px) 330px, 78vw', annotation: h.annotation, cls: 'frame--cover hero__frame' })}
    </div>
    <p class="hero__theme hero__item" style="--i:4">${esc(h.theme)}</p>
    <div class="btn-row hero__cta hero__item" style="--i:5">
      ${button({ ...h.primary, primary: true })}
      ${button(h.secondary)}
    </div>
  </div>
</section>`;
}

function about(site) {
  const a = site.about;
  const copy = [].concat(a.copy).map((p) => `<p>${esc(p)}</p>`).join('');
  const chips = a.chips.map((c) => `<li class="chip"><span class="chip__label">${esc(c.label)}</span><span class="chip__value">${esc(c.value)}</span></li>`).join('');
  const highlights = a.highlights
    .map((h, i) => `<li class="highlight"><span class="highlight__index mono" aria-hidden="true">A/${String(i + 1).padStart(2, '0')}</span><span>${esc(h)}</span></li>`)
    .join('');
  return `<section class="section about theme-paper reveal" id="about" aria-labelledby="about-title">
  ${VGRID}
  <div class="container">
    ${label(a.label)}
    <div class="grid">
      <div class="about__intro">
        <h2 class="display display--section" id="about-title">${accent(a.heading, 'Minh Anh')}</h2>
        <div class="body-copy about__copy">${copy}</div>
      </div>
      <div class="about__facts">
        <h3 class="sr-only">Scores</h3>
        <ul class="chips">${chips}</ul>
        <h3 class="sr-only">Highlights</h3>
        <ol class="highlights">${highlights}</ol>
        <div class="btn-row">${a.buttons.map(button).join('')}</div>
      </div>
    </div>
    <span class="about__wm halftone-text" aria-hidden="true">About</span>
  </div>
</section>`;
}

// Cards past this count sit behind the "See more projects" button (JS only)
const VISIBLE_PROJECTS = 4;

// Short decorative labels (cards and pop-ups)
const tags = (list) => (list?.length ? `<ul class="tags">${list.map((t) => `<li class="tag">${esc(t)}</li>`).join('')}</ul>` : '');

function projects(site, images) {
  const p = site.projects;
  const cards = p.items
    .map((it, i) => {
      const { teaser, chips } = site.popups.find((x) => x.slug === it.slug);
      return `<li${i >= VISIBLE_PROJECTS ? ' class="cards__more"' : ''}>
      <a class="card" href="#${it.slug}" aria-haspopup="dialog" data-popup="${it.slug}">
        <div class="card__media">
          ${picture(images, it.image, { sizes: '(min-width: 1024px) 390px, (min-width: 640px) 44vw, 90vw' })}
          <span class="card__index mono" aria-hidden="true">${esc(it.index)}</span>
        </div>
        <h3 class="card__title">${esc(it.name)}</h3>
        <div class="card__reveal"><div class="card__panel">
          <p class="card__desc">${esc(teaser)}</p>
          ${tags(chips)}
        </div></div>
      </a>
    </li>`;
    })
    .join('');
  return `<section class="section projects reveal" id="projects" aria-labelledby="projects-title">
  ${VGRID}
  <div class="container">
    ${label(p.label)}
    <div class="section-head">
      <h2 class="display display--section" id="projects-title">${esc(p.heading)} <span class="section-head__count" aria-hidden="true">(${String(p.items.length).padStart(2, '0')})</span></h2>
      <p class="section-head__sub">${esc(p.subheading)}</p>
    </div>
    <ul class="cards" id="projects-list">${cards}</ul>
    ${p.items.length > VISIBLE_PROJECTS ? `<div class="projects__more"><button class="btn btn--secondary projects__toggle" type="button" aria-expanded="false" aria-controls="projects-list" hidden>See more projects<span class="btn__icon" aria-hidden="true">↓</span></button></div>` : ''}
  </div>
</section>`;
}

function innovation(site, images) {
  const n = site.innovation;
  const copy = [].concat(n.copy).map((p) => `<p>${esc(p)}</p>`).join('');
  const stats = n.stats
    .map((s) => `<li class="stat"><span class="stat__value" aria-hidden="true">${esc(s.value)}</span><span class="stat__caption mono" aria-hidden="true">${esc(s.caption)}</span><span class="sr-only">${esc(s.sr)}</span></li>`)
    .join('');
  return `<section class="section innovation reveal" id="innovation" aria-labelledby="innovation-title">
  ${VGRID}
  <div class="container">
    ${label(n.label)}
    <div class="grid">
      <div class="innovation__text">
        <h2 class="heading-xl" id="innovation-title">${esc(n.heading)}</h2>
        <div class="body-copy">${copy}</div>
        ${n.note ? `<p class="body-copy innovation__note">${esc(n.note)}</p>` : ''}
        <ul class="stats">${stats}</ul>
        <div class="btn-row">${(n.buttons || [{ ...n.button, primary: true }]).map(button).join('')}</div>
      </div>
      <div class="innovation__media">
        <div class="innovation__wash" aria-hidden="true"></div>
        ${gridDecor('target')}
        ${frame(images, n.image, { sizes: '(min-width: 1024px) 500px, 92vw', annotation: n.annotation, cls: 'frame--chart' })}
      </div>
    </div>
  </div>
</section>`;
}

function contact(site) {
  const c = site.contact;
  const refs = site.flags.SHOW_REFERENCES
    ? `<div class="references"><h3 class="mono references__title">Referees</h3><ul>${c.references
        .map((r) => `<li><strong>${esc(r.name)}</strong><span>${esc(r.role)}</span><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></li>`)
        .join('')}</ul></div>`
    : '';
  return `<section class="section contact reveal" id="contact" aria-labelledby="contact-title">
  ${VGRID}
  <div class="contact__dots" aria-hidden="true"></div>
  <div class="container">
    ${label(c.label)}
    <h2 class="display" id="contact-title">${accent(c.heading, 'hello')}</h2>
    <p class="body-copy contact__copy">${esc(c.copy)}</p>
    <div class="btn-row">${button({ ...c.button, primary: true, large: true })}${(c.links || []).map((l) => button({ ...l, large: true })).join('')}</div>
    ${refs}
  </div>
</section>`;
}

function footer(site) {
  const f = site.footer;
  return `<footer class="footer">
  <div class="container footer__inner">
    <p class="footer__left">${esc(f.name)} · ${site.links.phone ? `${esc(site.links.phone)} · ` : ''}<a href="mailto:${esc(site.links.email)}">${esc(site.links.email)}</a></p>
    <p class="footer__right">
      <a href="${esc(site.links.github)}" target="_blank" rel="noopener">GitHub${NEW_TAB}</a>
      <a href="#top">${esc(f.backToTop)}</a>
    </p>
    <p class="footer__updated mono">Updated ${esc(site.meta.publishDate)}</p>
  </div>
</footer>`;
}

/* ------------------------------------------------------------------ pop-up articles */

function listItems(s) {
  return split(s)
    .map((item) => {
      // "(see Innovation)" becomes an in-dialog link to the research pop-up
      const html = esc(item).replace('(see Innovation)', '(<a href="#research" data-popup="research">see Innovation</a>)');
      return `<li>${html}</li>`;
    })
    .join('');
}

// Escaped text in which "[label](https://…)" becomes a link
const rich = (s) =>
  esc(s).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (_, text, href) => `<a href="${href}" target="_blank" rel="noopener">${text}${NEW_TAB}</a>`);

// Study item: "text", { term, text } or { term, items }
function studyItem(it) {
  if (typeof it === 'string') return `<li>${rich(it)}</li>`;
  const nested = it.items ? `<ul class="detail__list">${it.items.map(studyItem).join('')}</ul>` : '';
  return `<li><strong>${esc(it.term)}:</strong>${it.text ? ` ${rich(it.text)}` : ''}${nested}</li>`;
}

// Swipeable slides. Without JS they stack and the controls stay hidden;
// carousel.js wires the copy shown in the dialog.
// slides: [{ name, html, cls }]; thumbs: optional row of <button>s, one per slide
function carousel({ label, noun, slides, thumbs = '' }) {
  return `<div class="carousel">
    <div class="carousel__bar">
      <p class="carousel__status mono" aria-live="polite"></p>
      <button class="popup__btn carousel__prev" type="button" aria-label="Previous ${noun}"><span aria-hidden="true">←</span></button>
      <button class="popup__btn carousel__next" type="button" aria-label="Next ${noun}"><span aria-hidden="true">→</span></button>
    </div>
    ${thumbs}
    <div class="carousel__track" role="group" aria-label="${esc(label)}" tabindex="0">${slides
      .map((s, i) => `<div class="carousel__slide${s.cls ? ` ${s.cls}` : ''}" role="group" aria-label="${i + 1} of ${slides.length}" data-name="${esc(s.name)}">${s.html}</div>`)
      .join('')}</div>
  </div>`;
}

function studyTabs({ heading, cards }) {
  return collapsible(heading, cards.map((c) => ({
    title: c.title,
    html: `<div class="tab__body">${c.groups.map((g) => `<div class="detail"><h4 class="detail__label mono">${esc(g.title)}</h4><div class="detail__content"><ul class="detail__list">${g.items.map(studyItem).join('')}</ul></div></div>`).join('')}</div>`,
  })));
}

function detailRow(row, images, h = 'h3') {
  if (row.image) return `<div class="popup__image popup__image--inline">${frame(images, row.image, { sizes: '(min-width: 1024px) 820px, 92vw' })}</div>`;
  if (row.compare) {
    return `<div class="compare">${row.compare
      .map((c, i) => `<div class="compare__col${i ? ' compare__col--cant' : ''}"><h3 class="detail__label mono">${esc(c.label)}</h3><p>${esc(c.text)}</p></div>`)
      .join('')}</div>`;
  }
  let content;
  if (row.text) content = `<p>${esc(row.text)}</p>`;
  else if (row.list) content = `<ul class="detail__list">${listItems(row.list)}</ul>`;
  else if (row.steps) content = `<ol class="detail__steps">${split(row.steps).map((s) => `<li>${esc(s.replace(/^\d+\.\s*/, ''))}</li>`).join('')}</ol>`;
  else if (row.groups) {
    content = row.groups
      .map((g) => `<div class="dataset"><h4 class="dataset__name">${esc(g.dataset)}</h4><ul class="dataset__items">${g.items
        .map((it) => `<li><p>${esc(it.did)}</p><p class="dataset__result"><span class="mono">Result</span> ${esc(it.result)}</p></li>`)
        .join('')}</ul></div>`)
      .join('');
  }
  return `<div class="detail"><${h} class="detail__label mono">${esc(row.label)}</${h}><div class="detail__content">${content}</div></div>`;
}

/* Project pop-ups: cover, name, teaser, chips, roles, why, activities, links */

const POPUP_SIZES = '(min-width: 1100px) 1000px, 100vw';

// A string is a paragraph, an array is a list; empty fields print nothing
function field(name, value, h) {
  if (!value?.length) return '';
  const content = Array.isArray(value)
    ? `<ul class="detail__list">${value.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>`
    : `<p>${esc(value)}</p>`;
  return `<div class="detail"><${h} class="detail__label mono">${name}</${h}><div class="detail__content">${content}</div></div>`;
}

const fields = (x, h) => field('My role', x.role, h) + field('Result', x.result, h) + field('Learned', x.learned, h);

function activity(images, a) {
  const rows = fields(a, 'h4');
  const links = (a.goto ? [{ ...a.goto, primary: true }] : a.links || []).map(button).join('');
  return `${a.image ? `<div class="popup__image">${frame(images, a.image, { sizes: POPUP_SIZES })}</div>` : ''}
    <h3 class="activity__name">${esc(a.name)}</h3>
    ${a.date ? `<p class="activity__date mono">${esc(a.date)}</p>` : ''}
    <p class="activity__desc">${esc(a.description)}</p>
    ${rows ? `<div class="details">${rows}</div>` : ''}
    ${links ? `<div class="link-group">${links}</div>` : ''}`;
}

function activities(images, list) {
  const thumbs = `<div class="carousel__thumbs" role="group" aria-label="Choose an activity">${list
    .map((a, i) => {
      // An activity may have no (cleared) image: show its number instead
      const face = a.image ? picture(images, a.image.id, { sizes: '112px' }) : `<span class="mono" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>`;
      return `<button class="carousel__thumb" type="button" aria-label="${esc(a.name)}">${face}</button>`;
    })
    .join('')}</div>`;
  const slides = list.map((a) => ({ name: a.name, html: activity(images, a), cls: 'activity' }));
  return carousel({ label: 'Activities', noun: 'activity', slides, thumbs });
}

// Collapsible tabs: native <details>, so they work by keyboard and without JS
// tabs: [{ title, html }], where html carries its own .tab__body
function collapsible(heading, tabs) {
  return `<h3 class="popup__heading">${esc(heading)}</h3>
  <div class="tabs">${tabs.map((t) => `<details class="tab"><summary class="tab__label">${esc(t.title)}</summary>${t.html}</details>`).join('')}</div>`;
}

function aboutTabs({ heading, tabs }) {
  return collapsible(heading, tabs.map((t) => {
    const list = t.ordered ? 'ol' : 'ul';
    return { title: t.title, html: `<${list} class="${t.ordered ? 'detail__steps' : 'detail__list'} tab__body">${t.items.map((i) => `<li>${esc(i)}</li>`).join('')}</${list}>` };
  }));
}

function roleTable(roles) {
  return `<table class="roles"><thead><tr><th scope="col">Position</th><th scope="col">Time</th><th scope="col">Status</th></tr></thead><tbody>${roles
    .map((r) => `<tr><td>${esc(r.position)}</td><td>${esc(r.time)}</td><td>${esc(r.status)}</td></tr>`)
    .join('')}</tbody></table>`;
}

function projectArticle(images, p) {
  const links = (p.links || []).map(button).join('');
  const rows = field('Why', p.why, 'h3') + field('Snapshot', p.snapshot, 'h3') + fields(p, 'h3');
  return `<article class="popup-article" id="${p.slug}" aria-labelledby="${p.slug}-title" data-slug="${p.slug}">
  <div class="popup__image">${frame(images, p.image, { sizes: POPUP_SIZES })}</div>
  <h2 class="popup__title" id="${p.slug}-title" tabindex="-1">${esc(p.title)}</h2>
  ${p.date ? `<p class="popup__role mono">${esc(p.date)}</p>` : ''}
  <p class="popup__teaser">${esc(p.teaser)}</p>
  ${tags(p.chips)}
  ${p.roles ? roleTable(p.roles) : ''}
  ${rows ? `<div class="details">${rows}</div>` : ''}
  ${p.activities ? activities(images, p.activities) : ''}
  ${p.about ? aboutTabs(p.about) : ''}
  ${links ? `<div class="link-group">${links}</div>` : ''}
</article>`;
}

function article(site, images, p) {
  if (p.teaser) return projectArticle(images, p);
  const links = p.links.map((l) => button({ label: l.label, href: l.href })).filter(Boolean).join('');
  const role = p.roleDates ? `<p class="popup__role mono">${split(p.roleDates).map(esc).join('<br>')}</p>` : '';
  const intro = p.appIntro ? `<p class="popup__intro">${esc(site.sharedAppIntro)}</p>` : '';
  const study = p.study ? studyTabs(p.study) : '';
  const experience = p.experience
    ? `<h3 class="popup__heading">${esc(p.experience.heading)}</h3><div class="details">${p.experience.rows.map((r) => detailRow(r, images, 'h4')).join('')}</div>`
    : '';
  return `<article class="popup-article" id="${p.slug}" aria-labelledby="${p.slug}-title" data-slug="${p.slug}">
  <div class="popup__image">${frame(images, p.image, { sizes: '(min-width: 1024px) 820px, 100vw' })}</div>
  <h2 class="popup__title${p.study ? ' popup__title--big' : ''}" id="${p.slug}-title" tabindex="-1">${esc(p.title)}</h2>
  ${role}
  ${intro}
  ${p.rows?.length ? `<div class="details">${p.rows.map((r) => detailRow(r, images)).join('')}</div>` : ''}
  ${study}
  ${experience}
  ${links ? `<div class="link-group">${links}</div>` : ''}
</article>`;
}

function dialog() {
  return `<dialog class="popup" id="popup" aria-labelledby="popup-title">
  <div class="popup__frame">
    <div class="popup__bar">
      <button class="popup__btn popup__close" type="button" aria-label="Close"><span aria-hidden="true">✕</span></button>
      <div class="popup__nav">
        <button class="popup__btn popup__prev" type="button" aria-label="Previous project"><span aria-hidden="true">←</span></button>
        <span class="popup__counter mono" aria-live="polite"></span>
        <button class="popup__btn popup__next" type="button" aria-label="Next project"><span aria-hidden="true">→</span></button>
      </div>
    </div>
    <div class="popup__body"></div>
  </div>
</dialog>`;
}

export function render(site, images) {
  const order = site.projects.items.map((i) => i.slug).concat('research');
  const popups = order.map((slug) => site.popups.find((p) => p.slug === slug));
  return {
    body: `${header(site)}
<main id="main" tabindex="-1">
${hero(site, images)}
${about(site)}
${projects(site, images)}
${innovation(site, images)}
${contact(site)}
<div class="articles" id="details">
  <div class="container">
    ${popups.map((p) => article(site, images, p)).join('\n')}
  </div>
</div>
</main>
${footer(site)}
${dialog()}`,
    head: `<title>${esc(site.meta.title)}</title>
<meta name="description" content="${esc(site.meta.description)}">
<meta name="robots" content="index, follow">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(site.meta.title)}">
<meta property="og:description" content="${esc(site.meta.description)}">
<meta property="og:image" content="${esc(site.meta.ogImage)}">
<meta name="twitter:card" content="summary_large_image">`,
  };
}
