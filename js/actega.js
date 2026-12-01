/* =============================================================================
   ACTEGA.JS — Lógica modular en Vanilla JS para actega.html
   1. Menú hamburguesa móvil (apertura suave, animación a "X" y autocierre)
   2. Control independiente de múltiples carruseles (flechas, dots, teclado y táctil)
   ============================================================================= */

(() => {
  'use strict';

  const AUTOPLAY_INTERVAL = 5000;
  const SWIPE_THRESHOLD = 40;
  const MOBILE_BREAKPOINT = 768;

  /**
   * Inicializa el menú desplegable móvil (hamburguesa de 3 rayas).
   */
  function initMobileMenu() {
    const toggleBtn = document.getElementById('actegaMenuToggle');
    const mobileMenu = document.getElementById('actegaMobileMenu');
    const siteHeader = document.querySelector('header.site-header');

    if (!toggleBtn || !mobileMenu) return;

    function openMenu() {
      mobileMenu.classList.add('is-open');
      toggleBtn.classList.add('is-active');
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.setAttribute('aria-label', 'Cerrar menú de navegación');
    }

    function closeMenu() {
      mobileMenu.classList.remove('is-open');
      toggleBtn.classList.remove('is-active');
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.setAttribute('aria-label', 'Abrir menú de navegación');
    }

    function toggleMenu() {
      const isOpen = mobileMenu.classList.contains('is-open');
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    }

    toggleBtn.addEventListener('click', toggleMenu);

    // Cerrar automáticamente al seleccionar cualquier enlace o ancla
    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        closeMenu();
      });
    });

    // Cerrar con tecla Escape
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        closeMenu();
        toggleBtn.focus();
      }
    });

    // Cerrar al hacer clic fuera del encabezado
    document.addEventListener('click', (event) => {
      if (
        mobileMenu.classList.contains('is-open') &&
        siteHeader &&
        !siteHeader.contains(event.target)
      ) {
        closeMenu();
      }
    });

    // Limpiar estado móvil si la ventana crece a escritorio
    window.addEventListener('resize', () => {
      if (window.innerWidth > MOBILE_BREAKPOINT && mobileMenu.classList.contains('is-open')) {
        closeMenu();
      }
    });
  }

  /**
   * Inicializa un carrusel individual de forma aislada.
   * @param {HTMLElement} wrapper
   */
  function initCarousel(wrapper) {
    const track = wrapper.querySelector('.uv-carousel-track');
    const nextBtn = wrapper.querySelector('.uv-nav-btn.next');
    const prevBtn = wrapper.querySelector('.uv-nav-btn.prev');
    const dots = Array.from(wrapper.querySelectorAll('.uv-dot'));

    if (!track) return;

    const slides = Array.from(track.children);
    if (slides.length <= 1) return;

    let currentIndex = 0;
    let autoPlayTimer = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchDeltaX = 0;
    let isSwiping = false;

    function updateSlide(index) {
      if (index < 0) {
        currentIndex = slides.length - 1;
      } else if (index >= slides.length) {
        currentIndex = 0;
      } else {
        currentIndex = index;
      }

      track.style.transform = `translateX(-${currentIndex * 100}%)`;

      dots.forEach((dot, idx) => {
        const isActive = idx === currentIndex;
        dot.classList.toggle('active', isActive);
        dot.setAttribute('aria-selected', String(isActive));
      });
    }

    function stopAutoplay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
    }

    function startAutoplay() {
      stopAutoplay();
      autoPlayTimer = setInterval(() => {
        updateSlide(currentIndex + 1);
      }, AUTOPLAY_INTERVAL);
    }

    function resetAutoplay() {
      stopAutoplay();
      startAutoplay();
    }

    // Navegación con flechas
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        updateSlide(currentIndex + 1);
        resetAutoplay();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        updateSlide(currentIndex - 1);
        resetAutoplay();
      });
    }

    // Navegación por puntos indicadores (dots)
    dots.forEach((dot, idx) => {
      dot.addEventListener('click', () => {
        const targetIndex = Number.isInteger(Number(dot.dataset.index))
          ? parseInt(dot.dataset.index, 10)
          : idx;
        updateSlide(targetIndex);
        resetAutoplay();
      });
    });

    // Navegación con teclado (flechas izquierda/derecha)
    wrapper.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        updateSlide(currentIndex + 1);
        resetAutoplay();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        updateSlide(currentIndex - 1);
        resetAutoplay();
      }
    });

    // Soporte táctil (swipe horizontal en móvil/tablet)
    wrapper.addEventListener(
      'touchstart',
      (event) => {
        if (event.touches.length !== 1) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
        touchDeltaX = 0;
        isSwiping = true;
        stopAutoplay();
      },
      { passive: true }
    );

    wrapper.addEventListener(
      'touchmove',
      (event) => {
        if (!isSwiping || event.touches.length !== 1) return;
        const dx = event.touches[0].clientX - touchStartX;
        const dy = event.touches[0].clientY - touchStartY;

        if (Math.abs(dx) > Math.abs(dy)) {
          touchDeltaX = dx;
        }
      },
      { passive: true }
    );

    wrapper.addEventListener('touchend', () => {
      if (!isSwiping) return;
      isSwiping = false;

      if (Math.abs(touchDeltaX) >= SWIPE_THRESHOLD) {
        if (touchDeltaX < 0) {
          updateSlide(currentIndex + 1);
        } else {
          updateSlide(currentIndex - 1);
        }
      }

      touchDeltaX = 0;
      startAutoplay();
    });

    wrapper.addEventListener('touchcancel', () => {
      isSwiping = false;
      touchDeltaX = 0;
      startAutoplay();
    });

    // Pausa en hover y al ocultar pestaña
    wrapper.addEventListener('mouseenter', stopAutoplay);
    wrapper.addEventListener('mouseleave', startAutoplay);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopAutoplay();
      } else {
        startAutoplay();
      }
    });

    updateSlide(0);
    startAutoplay();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    document.querySelectorAll('.uv-carousel-wrapper').forEach(initCarousel);
  });
})();
