
(function() {
  'use strict';

  /* ========== CUSTOM CURSOR ========== */
  const reticle = document.querySelector('.cursor-reticle');
  const ring = document.querySelector('.cursor-ring');
  let mouseX = -100, mouseY = -100;
  let ringX = -100, ringY = -100;

  document.addEventListener('mousemove', function(e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
    reticle.style.transform = 'translate(' + mouseX + 'px, ' + mouseY + 'px) translate(-50%, -50%)';
  }, { passive: true });

  function animateRing() {
    ringX += (mouseX - ringX) * 0.15;
    ringY += (mouseY - ringY) * 0.15;
    ring.style.transform = 'translate(' + ringX + 'px, ' + ringY + 'px) translate(-50%, -50%)';
    requestAnimationFrame(animateRing);
  }
  animateRing();

  /* ========== HERO BOOT SEQUENCE ========== */
  var titleEl = document.getElementById('hero-title');
  var taglineEl = document.getElementById('hero-tagline');
  var subEl = document.getElementById('hero-sub');

  var titleWords = titleEl.querySelectorAll('.word');

  var taglineText = "Beyond imagination, through craftsmanship.";
  var subText = "Ultra imaginationem, per artificium.";

  function wrapWords(text) {
    return text.split(' ').map(function(w) {
      return '<span class="word">' + w + '</span>';
    }).join(' ');
  }

  taglineEl.innerHTML = wrapWords(taglineText);
  subEl.innerHTML = wrapWords(subText);

  var allWords = [];
  titleWords.forEach(function(w) { allWords.push(w); });
  taglineEl.querySelectorAll('.word').forEach(function(w) { allWords.push(w); });
  subEl.querySelectorAll('.word').forEach(function(w) { allWords.push(w); });

  var baseDelay = 200;
  var wordDelay = 90;

  allWords.forEach(function(word, i) {
    setTimeout(function() {
      word.classList.add('revealed');
    }, baseDelay + i * wordDelay);
  });

  /* ========== NAV SCROLL STATE ========== */
  var nav = document.getElementById('nav');
  var hero = document.getElementById('hero');

  var navObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        nav.classList.remove('nav-scrolled');
      } else {
        nav.classList.add('nav-scrolled');
      }
    });
  }, { threshold: 0, rootMargin: '-56px 0px 0px 0px' });

  navObserver.observe(hero);

  /* ========== PRODUCT CARD SCROLL ANIMATION ========== */
  var cards = document.querySelectorAll('.product-card, .service-row');

  var cardObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('card-visible');
        cardObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  cards.forEach(function(card) {
    cardObserver.observe(card);
  });

  /* ========== SECTION HEADER GLITCH ========== */
  var headers = document.querySelectorAll('[data-glitch]');

  var glitchObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('glitch-active');
        glitchObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  headers.forEach(function(h) {
    glitchObserver.observe(h);
  });

  /* ========== MOBILE NAV TOGGLE ========== */
  var navToggle = document.querySelector('.nav-toggle');
  var navLinks = document.querySelector('.nav-links');

  navToggle.addEventListener('click', function() {
    var isOpen = navLinks.classList.toggle('nav-open');
    navToggle.classList.toggle('nav-toggle-active', isOpen);
    navToggle.setAttribute('aria-expanded', isOpen);
  });

  navLinks.querySelectorAll('a').forEach(function(link) {
    link.addEventListener('click', function() {
      navLinks.classList.remove('nav-open');
      navToggle.classList.remove('nav-toggle-active');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ========== SUBTLE PARALLAX ON BACKGROUND LAYERS ========== */
  var scanLayer = document.querySelector('.scan-layer');
  var gridLayer = document.querySelector('.grid-layer');
  var ticking = false;

  window.addEventListener('scroll', function() {
    if (!ticking) {
      requestAnimationFrame(function() {
        var scrollY = window.pageYOffset;
        scanLayer.style.transform = 'translateY(' + (scrollY * 0.08) + 'px)';
        gridLayer.style.transform = 'translateY(' + (scrollY * 0.04) + 'px)';
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  /* ========== DEPARTURE MODAL + WARP TRANSITION ==========
     Every card with data-leave asks before leaving for its own site. The modal
     text comes from the card: data-leave (product name), data-leave-desc and,
     for Concourser only, data-warp (its site plays a matching warp-in). */
  var leaveCards = document.querySelectorAll('[data-leave]');

  /* If the page is restored from the back/forward cache after warping out,
     the overlay is still in the DOM. Clear it. */
  window.addEventListener('pageshow', function () {
    document.querySelectorAll('.warp-out').forEach(function (n) { n.remove(); });
  });

  var leaveModal = document.getElementById('leave-modal');

  function warpTo(card, x, y) {
    var dest = card.getAttribute('href') + (card.hasAttribute('data-warp') ? '?warp=1' : '');

    /* Reduced motion skips the animation but still leaves the site. */
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.location.href = dest;
      return;
    }

    var ov = document.createElement('div');
    ov.className = 'warp-out';
    ov.style.setProperty('--cx', x + 'px');
    ov.style.setProperty('--cy', y + 'px');
    ov.innerHTML =
      '<div class="wfill"></div>' +
      '<span class="wring"></span>' +
      '<span class="wring"></span>' +
      '<span class="wring"></span>' +
      '<span class="wlabel"></span>';
    ov.querySelector('.wlabel').textContent = '// LAUNCHING : ' + card.getAttribute('data-leave').toUpperCase();
    document.body.appendChild(ov);

    setTimeout(function() { window.location.href = dest; }, 760);
  }

  if (leaveCards.length && leaveModal) {
    var originX = 0, originY = 0, target = null;
    var descEl = leaveModal.querySelector('.lm-desc');
    var textEl = leaveModal.querySelector('.lm-text');

    var closeLeave = function () { leaveModal.classList.remove('open'); };

    leaveCards.forEach(function (card) {
      card.addEventListener('click', function(e) {
        /* Let modified clicks (new tab etc.) fall through to plain navigation. */
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

        e.preventDefault();
        target = card;
        originX = e.clientX;
        originY = e.clientY;
        descEl.textContent = card.getAttribute('data-leave-desc');
        textEl.textContent = 'Are you sure that you want to leave the Rikoukei Labs company site to visit the ' + card.getAttribute('data-leave') + ' product site?';
        leaveModal.classList.add('open');
      });
    });

    leaveModal.querySelector('.lm-yes').addEventListener('click', function (ev) {
      closeLeave();
      if (target) warpTo(target, ev.clientX || originX, ev.clientY || originY);
    });
    leaveModal.querySelector('.lm-no').addEventListener('click', closeLeave);
    leaveModal.querySelector('.lm-close').addEventListener('click', closeLeave);
    leaveModal.addEventListener('click', function (ev) { if (ev.target === leaveModal) closeLeave(); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeLeave(); });

    /* Back/forward cache can restore the page with the modal still open. */
    window.addEventListener('pageshow', closeLeave);
  }

})();
