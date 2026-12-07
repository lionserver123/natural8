(function (global) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var REG_HOST = 'n8.tz6868.com/login?id=register';
  window.dataLayer = window.dataLayer || [];

  var ga4Id = (typeof window.N8_GA4_ID === 'string' && window.N8_GA4_ID.trim())
    || (document.querySelector('meta[name="n8-ga4-id"]')?.getAttribute('content') || '').trim();

  if (ga4Id && /^G-[A-Z0-9]+$/i.test(ga4Id)) {
    if (typeof window.gtag !== 'function') {
      window.gtag = function () { window.dataLayer.push(arguments); };
    }
    window.gtag('js', new Date());
    window.gtag('config', ga4Id, { send_page_view: true });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga4Id);
    document.head.appendChild(s);
  }

  function currentPage() {
    var path = (window.location && window.location.pathname) || '';
    var seg = path.split('/').filter(Boolean).pop();
    return seg || 'index.html';
  }

  function resolveSection(el) {
    var sec = el.closest('section[id], article[id], aside[id], header, footer, nav, dialog');
    if (!sec) return 'main';
    if (sec.id) return sec.id;
    return (sec.tagName || 'main').toLowerCase();
  }

  function track(eventName, payload) {
    var entry = Object.assign({ event: eventName, source_page: currentPage() }, payload);
    window.dataLayer.push(entry);
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, payload);
    }
  }

  document.addEventListener('click', function (ev) {
    var link = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (href.indexOf(REG_HOST) === -1) return;
    var ctaText = (link.textContent || link.getAttribute('aria-label') || 'register').replace(/\s+/g, ' ').trim().slice(0, 80);
    track('tz_register_click', {
      source_page: currentPage(),
      cta_text: ctaText,
      cta_section: resolveSection(link),
      destination: href
    });
  }, true);

  window.addEventListener('n8:tool_calculate', function (ev) {
    var detail = (ev && ev.detail && typeof ev.detail === 'object') ? ev.detail : {};
    track('n8_tool_calculate', Object.assign({
      tool: detail.tool || 'unknown',
      source_page: currentPage()
    }, detail));
  });

  global.N8Analytics = { track: track, currentPage: currentPage };
})(typeof window !== 'undefined' ? window : globalThis);
