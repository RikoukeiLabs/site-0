
(function() {
  'use strict';
  /* Custom cursor (matches homepage) */
  var reticle = document.querySelector('.cursor-reticle');
  var ring = document.querySelector('.cursor-ring');
  var mouseX = -100, mouseY = -100, ringX = -100, ringY = -100;
  document.addEventListener('mousemove', function(e) {
    mouseX = e.clientX; mouseY = e.clientY;
    reticle.style.transform = 'translate(' + mouseX + 'px, ' + mouseY + 'px) translate(-50%, -50%)';
  }, { passive: true });
  (function animateRing() {
    ringX += (mouseX - ringX) * 0.15;
    ringY += (mouseY - ringY) * 0.15;
    ring.style.transform = 'translate(' + ringX + 'px, ' + ringY + 'px) translate(-50%, -50%)';
    requestAnimationFrame(animateRing);
  })();

  /* Mobile nav toggle */
  var navToggle = document.querySelector('.nav-toggle');
  var navLinks = document.querySelector('.nav-links');
  navToggle.addEventListener('click', function() {
    var isOpen = navLinks.classList.toggle('nav-open');
    navToggle.classList.toggle('nav-toggle-active', isOpen);
    navToggle.setAttribute('aria-expanded', isOpen);
  });
})();
