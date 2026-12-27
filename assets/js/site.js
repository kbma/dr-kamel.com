// Interactions du thème — JavaScript natif, sans dépendance
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // hauteur de l'en-tête + du sommaire collant éventuel (page Formations)
  const headerH = () => ($('[data-header]')?.offsetHeight || 80) + ($('.page-toc')?.offsetHeight || 0);

  // --- Menu mobile ---
  const toggle = $('[data-nav-toggle]');
  const nav = $('[data-nav]');
  if (toggle && nav) {
    const set = (open) => { nav.classList.toggle('open', open); toggle.classList.toggle('open', open); toggle.setAttribute('aria-expanded', String(open)); };
    toggle.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  }

  // --- En-tête : ombre au défilement + bouton haut de page ---
  const header = $('[data-header]');
  const toTop = $('[data-back-to-top]');
  const onScroll = () => {
    header && header.classList.toggle('scrolled', window.scrollY > 10);
    toTop && toTop.classList.toggle('show', window.scrollY > 400);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop && toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  // --- Défilement vers les ancres de la page courante (/#contact…) ---
  const scrollToId = (id) => {
    const el = document.getElementById(id);
    if (!el) return false;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - headerH(), behavior: reduce ? 'auto' : 'smooth' });
    return true;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    if (scrollToId(url.hash.slice(1))) { e.preventDefault(); history.replaceState(null, '', url.hash); }
  });
  if (location.hash) window.addEventListener('load', () => scrollToId(location.hash.slice(1)));

  // --- Apparition au défilement ---
  if ('IntersectionObserver' in window && !reduce) {
    const els = $$('.reveal').filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.9);
    els.forEach((el) => el.classList.add('pre'));
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.remove('pre'); io.unobserve(en.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => io.observe(el));
  }

  // --- Slider principal ---
  const slider = $('[data-slider]');
  if (slider) {
    const slides = $$('.slide', slider);
    const dots = $$('[data-slide-to]', slider);
    let i = 0, timer;
    const go = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('active', k === i); s.setAttribute('aria-hidden', String(k !== i)); });
      dots.forEach((d, k) => d.classList.toggle('active', k === i));
    };
    const play = () => { if (!reduce && slides.length > 1) timer = setInterval(() => go(i + 1), 6500); };
    const stop = () => clearInterval(timer);
    $('[data-slide-prev]', slider)?.addEventListener('click', () => { stop(); go(i - 1); play(); });
    $('[data-slide-next]', slider)?.addEventListener('click', () => { stop(); go(i + 1); play(); });
    dots.forEach((d) => d.addEventListener('click', () => { stop(); go(+d.dataset.slideTo); play(); }));
    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', play);
    // Balayage tactile
    let x0 = null;
    slider.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) { stop(); go(i + (dx < 0 ? 1 : -1) * (document.dir === 'rtl' ? -1 : 1)); play(); }
      x0 = null;
    });
    play();
  }

  // --- Compteurs animés ---
  const counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduce) {
    const fmt = new Intl.NumberFormat(document.documentElement.lang || 'fr');
    counters.forEach((c) => { c.textContent = '0'; });
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target, target = +el.dataset.count, start = performance.now(), dur = 1600;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        el.textContent = fmt.format(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      io.unobserve(el);
    }), { threshold: 0.4 });
    counters.forEach((c) => io.observe(c));
  }

  // --- Carrousels des sessions ---
  $$('[data-carousel]').forEach((box) => {
    const imgs = $$('.session-image', box), dots = $$('[data-dot]', box), counter = $('[data-current]', box);
    let i = 0, timer;
    const show = (n) => {
      i = (n + imgs.length) % imgs.length;
      imgs.forEach((im, k) => im.classList.toggle('active', k === i));
      dots.forEach((d, k) => d.classList.toggle('active', k === i));
      if (counter) counter.textContent = String(i + 1);
    };
    const start = () => { if (!reduce) timer = setInterval(() => show(i + 1), 4500); };
    $('[data-prev]', box).addEventListener('click', (e) => { e.preventDefault(); show(i - 1); });
    $('[data-next]', box).addEventListener('click', (e) => { e.preventDefault(); show(i + 1); });
    dots.forEach((d) => d.addEventListener('click', (e) => { e.preventDefault(); show(+d.dataset.dot); }));
    box.addEventListener('mouseenter', () => clearInterval(timer));
    box.addEventListener('mouseleave', start);
    start();
  });

  // --- Formulaire de contact (site statique : ouvre WhatsApp ou l'email du visiteur, message prérempli) ---
  const CONTACT_WHATSAPP = '21626388202';
  const CONTACT_EMAIL = 'abbassi.kamel@gmail.com';
  $$('[data-contact-form]').forEach((form) => {
    const status = $('[data-contact-status]', form);
    const btn = $('button[type="submit"]', form);
    $('.captcha-row', form)?.remove();
    btn.textContent = 'Envoyer par WhatsApp';
    const mailBtn = btn.cloneNode(true);
    mailBtn.textContent = 'Envoyer par email';
    mailBtn.value = 'email';
    mailBtn.style.marginTop = '10px';
    btn.after(mailBtn);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const v = (k) => String(d.get(k) || '').trim();
      if (v('hp')) return;
      const formation = v('formation') === '__autre' ? 'Autre / Sur mesure' : v('formation');
      const body = [
        ['Nom', v('name')],
        ['Email', v('email')],
        ['Téléphone', v('phone')],
        ['Organisation', v('organisation')],
        ['Formation', formation],
        ['Participants', v('participants')],
        ['Date souhaitée', v('date_souhaitee').split('-').reverse().join('/')],
        ['Sujet', v('subject')],
      ].filter((l) => l[1]).map((l) => l[0] + ' : ' + l[1]).join('\n') + '\n\n' + v('message');
      if (e.submitter && e.submitter.value === 'email') {
        const subject = v('subject') || formation || 'Demande depuis dr-kamel.com';
        location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body.replace(/\n/g, '\r\n'));
        status.textContent = 'Votre messagerie va s\'ouvrir : appuyez sur Envoyer pour transmettre le message. Si rien ne s\'ouvre, écrivez à ' + CONTACT_EMAIL + '.';
      } else {
        window.open('https://wa.me/' + CONTACT_WHATSAPP + '?text=' + encodeURIComponent(body), '_blank', 'noopener');
        status.textContent = 'WhatsApp va s\'ouvrir : appuyez sur Envoyer pour transmettre le message. Si rien ne s\'ouvre, utilisez l\'envoi par email.';
      }
    });
  });

  // --- Site en français uniquement : retire les liens vers les anciennes versions EN et AR ---
  $$('.lang-switch, link[rel="alternate"][hreflang]').forEach((el) => el.remove());

  // --- Icônes Facebook : page officielle ---
  $$('a[href="https://www.facebook.com/"]').forEach((a) => { a.href = 'https://www.facebook.com/ia.pratique.formation'; });

  // --- Liste des articles : recherche et catégories dans le navigateur (site statique) ---
  const list = $('#liste');
  const search = $('.search-box input[name="q"]');
  if (list && search) {
    const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'").toLowerCase();
    const cards = $$('.post-card', list).map((el) => ({ el, text: norm(el.textContent), cat: $('.card-tag', el).textContent.split('·')[0].trim() }));
    const info = $('.results-info');
    const tabs = $$('.category-tabs .tab-btn').map((el) => ({ el, cat: new URL(el.href).searchParams.get('cat') || '' }));
    $('.pagination-wrapper')?.remove();
    tabs.forEach((t) => {
      const n = cards.filter((c) => !t.cat || c.cat === t.cat).length;
      const small = $('small', t.el);
      if (small) small.textContent = '(' + n + ')';
      t.el.hidden = n === 0;
      if (n === 0) t.el.style.display = 'none';
    });
    let cat = '';
    const apply = () => {
      const words = norm(search.value).split(/\s+/).filter(Boolean);
      let n = 0;
      cards.forEach((c) => {
        const ok = (!cat || c.cat === cat) && words.every((w) => c.text.includes(w));
        c.el.style.display = ok ? '' : 'none';
        if (ok) { n += 1; c.el.classList.remove('pre'); }
      });
      tabs.forEach((t) => {
        t.el.classList.toggle('active', t.cat === cat);
        if (t.cat === cat) t.el.setAttribute('aria-current', 'page'); else t.el.removeAttribute('aria-current');
      });
      if (info) info.textContent = n === 0 ? 'Aucun article trouvé' : n + (n > 1 ? ' articles' : ' article');
    };
    const save = () => {
      const p = new URLSearchParams();
      if (cat) p.set('cat', cat);
      if (search.value.trim()) p.set('q', search.value.trim());
      history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
    };
    tabs.forEach((t) => t.el.addEventListener('click', (e) => { e.preventDefault(); cat = t.cat; apply(); save(); }));
    search.addEventListener('input', () => { apply(); save(); });
    search.form.addEventListener('submit', (e) => { e.preventDefault(); apply(); save(); });
    const p0 = new URLSearchParams(location.search);
    search.value = p0.get('q') || '';
    cat = tabs.some((t) => t.cat === p0.get('cat')) ? p0.get('cat') : '';
    apply();
  }

  // --- Mesure d'audience : temps de lecture (onglet visible) + clics sur les articles externes ---
  const viewToken = document.body.dataset.v;
  if (viewToken && navigator.sendBeacon) {
    let visibleMs = 0, since = document.visibilityState === 'visible' ? Date.now() : null;
    const send = () => {
      if (since !== null) { visibleMs += Date.now() - since; since = document.visibilityState === 'visible' ? Date.now() : null; }
      const d = Math.round(visibleMs / 1000);
      if (d < 1) return;
      const fd = new FormData();
      fd.append('v', viewToken);
      fd.append('d', String(d));
      navigator.sendBeacon('/t', fd);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') send();
      else since = Date.now();
    });
    window.addEventListener('pagehide', send);
    setInterval(() => { if (document.visibilityState === 'visible') send(); }, 30000); // filet de sécurité
    // Signal « vrai navigateur » (les robots qui n'exécutent pas la page ne sont pas comptés)
    setTimeout(() => { const fd = new FormData(); fd.append('v', viewToken); fd.append('d', '0'); navigator.sendBeacon('/t', fd); }, 1500);

    document.addEventListener('click', (e) => {
      const a = e.target.closest('a.source-link');
      if (!a) return;
      const fd = new FormData();
      fd.append('v', viewToken);
      fd.append('url', a.href);
      fd.append('title', document.querySelector('.page-title h1')?.textContent.trim() || '');
      fd.append('source', a.textContent.replace('↗', '').trim());
      navigator.sendBeacon('/t/click', fd);
    });
  }

  // --- Sommaire de page : surligne la section en cours ---
  const tocLinks = $$('.page-toc a[href^="#"]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const byId = Object.fromEntries(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const tocIo = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      tocLinks.forEach((a) => a.classList.remove('active'));
      byId[en.target.id]?.classList.add('active');
    }), { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(byId).forEach((id) => { const el = document.getElementById(id); if (el) tocIo.observe(el); });
  }

  // --- Vidéo Facebook : chargée seulement au clic ---
  const loadEmbeds = () => $$('.video-facade').forEach((f) => {
    const ifr = document.createElement('iframe');
    ifr.src = f.dataset.embed;
    ifr.title = 'Reel';
    ifr.setAttribute('allowfullscreen', '');
    ifr.setAttribute('scrolling', 'no');
    ifr.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';
    f.replaceWith(ifr);
  });
  $$('[data-load-embed]').forEach((b) => b.addEventListener('click', loadEmbeds));

  // --- Visionneuse de la galerie ---
  const lb = $('[data-lightbox-box]');
  if (lb) {
    const img = $('img', lb);
    const close = () => { lb.hidden = true; img.src = ''; };
    $$('[data-lightbox]').forEach((b) => b.addEventListener('click', () => {
      img.src = b.dataset.lightbox;
      img.alt = b.dataset.title;
      $('h3', lb).textContent = b.dataset.title;
      $('p', lb).textContent = b.dataset.category;
      lb.hidden = false;
    }));
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('[data-lightbox-close]')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) close(); });
  }
})();

// --- Google Analytics 4 (chargé sur toutes les pages, uniquement sur le site en ligne) ---
(function () {
  'use strict';
  if (!/^(www\.)?dr-kamel\.com$/.test(location.hostname)) return;
  const GA_ID = 'G-VV3ZJ7MC7P';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  // Publicité : jamais de cookies. Mesure d'audience : pas de cookies en Europe (EEE, Royaume-Uni, Suisse) sans consentement.
  const ads = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  window.gtag('consent', 'default', { ...ads, analytics_storage: 'granted' });
  window.gtag('consent', 'default', {
    ...ads,
    analytics_storage: 'denied',
    region: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'],
  });
  // Choix du visiteur (bandeau), conservé 6 mois sur son appareil
  const KEY = 'consentement-mesure';
  const readChoice = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      return c && Date.now() - c.date < 182 * 864e5 ? c.choix : null;
    } catch (e) { return null; }
  };
  const apply = (choix) => {
    window.gtag('consent', 'update', { analytics_storage: choix === 'oui' ? 'granted' : 'denied' });
    if (choix === 'oui') return;
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n)).forEach((n) => {
      document.cookie = n + '=; Max-Age=0; path=/; domain=.dr-kamel.com';
      document.cookie = n + '=; Max-Age=0; path=/';
    });
  };
  const saved = readChoice();
  if (saved) apply(saved);
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);

  // --- Événements de contact (événements clés dans Google Analytics) ---
  const track = (nom, params) => window.gtag('event', nom, { ...params, transport_type: 'beacon' });
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (/^https:\/\/wa\.me\/\+?\d/.test(a.href)) track('clic_whatsapp');
    else if (a.protocol === 'tel:') track('clic_telephone');
    else if (a.protocol === 'mailto:') track('clic_email');
    else if (/(^|\.)udemy\.com$/.test(a.hostname)) track('clic_udemy', { lien: a.origin + a.pathname });
  });

  // --- Bandeau de consentement : affiché d'office aux visiteurs européens (d'après le fuseau horaire) ---
  let banner = null;
  const showBanner = () => {
    if (!banner) {
      banner = document.createElement('div');
      banner.className = 'cookie-banner';
      banner.setAttribute('role', 'region');
      banner.setAttribute('aria-label', 'Cookies de mesure d’audience');
      banner.innerHTML = '<div class="container cookie-inner"><div class="cookie-copy"><h2>Cookies de mesure d’audience</h2><p>'
        + 'Avec votre accord, ce site utilise Google Analytics pour compter ses visites et savoir quelles pages sont lues. Aucun cookie publicitaire. '
        + 'Vous pouvez changer d’avis à tout moment avec le lien « Cookies » en bas de page. '
        + '<a href="https://policies.google.com/technologies/partner-sites?hl=fr" target="_blank" rel="noopener">Comment Google utilise ces données</a></p></div>'
        + '<div class="cookie-actions"><button type="button" class="btn btn-sm btn-gold" data-choix="non">Refuser</button>'
        + '<button type="button" class="btn btn-sm btn-gold" data-choix="oui">Accepter</button></div></div>';
      banner.addEventListener('click', (e) => {
        const b = e.target.closest('[data-choix]');
        if (!b) return;
        try { localStorage.setItem(KEY, JSON.stringify({ choix: b.dataset.choix, date: Date.now() })); } catch (err) { /* stockage indisponible */ }
        apply(b.dataset.choix);
        banner.hidden = true;
      });
      document.body.appendChild(banner);
    }
    banner.hidden = false;
  };
  const foot = document.querySelector('.footer-bottom-inner');
  if (foot) {
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'link-btn';
    link.textContent = 'Cookies';
    link.addEventListener('click', showBanner);
    foot.appendChild(link);
  }
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const europe = /^(Europe\/|Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)|Africa\/Ceuta|Arctic\/|Asia\/(Nicosia|Famagusta))/.test(tz);
  if (europe && !saved) showBanner();
})();
