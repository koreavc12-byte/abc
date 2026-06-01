/**
 * ==========================================================================
 * Kim Su-hong Portfolio — app.js
 * Language Toggle (KR/EN) | Typing Animation | Scroll Reveal | Skill Bars
 * ==========================================================================
 */

'use strict';

/* --------------------------------------------------------------------------
   CONFIG
   -------------------------------------------------------------------------- */
const TYPING_KO = ['생산관리 전문가', '영업 전문가', '스포츠 마케터'];
const TYPING_EN = ['Production Manager', 'Sales Professional', 'Sports Marketer'];

let currentLang  = 'ko';   // 'ko' | 'en'
let typingTimer  = null;
let typingIndex  = 0;
let charIndex    = 0;
let isDeleting   = false;

/* --------------------------------------------------------------------------
   DOM REFS
   -------------------------------------------------------------------------- */
const body          = document.body;
const navbar        = document.getElementById('navbar');
const langToggleBtn = document.getElementById('lang-toggle');
const hamburger     = document.getElementById('hamburger');
const navMenu       = document.getElementById('nav-menu');
const typingEl      = document.getElementById('typing-text');
const contactForm   = document.getElementById('contact-form');
const formNotice    = document.getElementById('form-notice');
const navLinks      = document.querySelectorAll('.nav-link');
const sections      = document.querySelectorAll('section[id]');
const barFills      = document.querySelectorAll('.bar-fill');

/* ==========================================================================
   1. LANGUAGE TOGGLE
   ========================================================================== */
function applyLang(lang) {
  currentLang = lang;
  body.classList.toggle('lang-ko', lang === 'ko');
  body.classList.toggle('lang-en', lang === 'en');

  /* Swap all data-ko / data-en text nodes */
  document.querySelectorAll('[data-ko]').forEach(el => {
    const txt = lang === 'ko' ? el.dataset.ko : el.dataset.en;
    if (txt !== undefined) {
      /* If the element is an input/button, update value; else textContent */
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.placeholder = txt;
      } else {
        el.textContent = txt;
      }
    }
  });

  /* Reset typing animation with new language words */
  clearTimeout(typingTimer);
  typingIndex = 0;
  charIndex   = 0;
  isDeleting  = false;
  if (typingEl) typingEl.textContent = '';
  startTyping();

  /* Persist preference */
  try { localStorage.setItem('portfolio_lang', lang); } catch(_) {}
}

if (langToggleBtn) {
  langToggleBtn.addEventListener('click', () => {
    applyLang(currentLang === 'ko' ? 'en' : 'ko');
  });
}

/* ==========================================================================
   2. TYPING ANIMATION
   ========================================================================== */
function startTyping() {
  const words = currentLang === 'ko' ? TYPING_KO : TYPING_EN;

  function tick() {
    const word    = words[typingIndex % words.length];
    const current = isDeleting
      ? word.slice(0, charIndex - 1)
      : word.slice(0, charIndex + 1);

    if (typingEl) typingEl.textContent = current;

    if (!isDeleting && current === word) {
      /* Finished typing — pause then delete */
      isDeleting = true;
      typingTimer = setTimeout(tick, 1800);
    } else if (isDeleting && current === '') {
      /* Finished deleting — move to next word */
      isDeleting = false;
      typingIndex++;
      typingTimer = setTimeout(tick, 350);
    } else {
      charIndex = isDeleting ? charIndex - 1 : charIndex + 1;
      typingTimer = setTimeout(tick, isDeleting ? 55 : 90);
    }
  }

  typingTimer = setTimeout(tick, 600);
}

/* ==========================================================================
   3. NAVBAR — scroll background + active link tracking
   ========================================================================== */
function onScroll() {
  /* Sticky background */
  if (window.scrollY > 40) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }

  /* Active nav link based on current section in viewport */
  let current = '';
  sections.forEach(sec => {
    const top = sec.getBoundingClientRect().top;
    if (top <= 100) current = sec.id;
  });

  navLinks.forEach(link => {
    link.classList.toggle(
      'active',
      link.getAttribute('href') === `#${current}`
    );
  });
}

window.addEventListener('scroll', onScroll, { passive: true });
onScroll(); // run once on load

/* ==========================================================================
   4. HAMBURGER MENU (mobile)
   ========================================================================== */
if (hamburger && navMenu) {
  hamburger.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('open');
    hamburger.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', isOpen);
  });

  /* Close on nav link click */
  navMenu.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('open');
      hamburger.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ==========================================================================
   5. SCROLL REVEAL + SKILL BAR TRIGGER (IntersectionObserver)
   ========================================================================== */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      /* Staggered delay based on sibling index */
      const delay = Math.min(i * 80, 400);
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, delay);
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal, .anim-left, .anim-right').forEach(el => {
  revealObserver.observe(el);
});

/* --------------------------------------------------------------------------
   Skill bar animation — triggered once when the skills section scrolls into view
   -------------------------------------------------------------------------- */
const skillObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      barFills.forEach(fill => {
        const target = fill.dataset.w || '0';
        /* Small stagger so bars don't all animate simultaneously */
        setTimeout(() => {
          fill.style.width = target + '%';
        }, 200);
      });
      skillObserver.disconnect();
    }
  });
}, { threshold: 0.3 });

const skillsSection = document.getElementById('skills');
if (skillsSection) skillObserver.observe(skillsSection);

/* ==========================================================================
   6. CONTACT FORM — client-side validation + mailto fallback
   ========================================================================== */
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const name    = document.getElementById('f-name')?.value.trim()    || '';
    const email   = document.getElementById('f-email')?.value.trim()   || '';
    const company = document.getElementById('f-company')?.value.trim() || '';
    const msg     = document.getElementById('f-msg')?.value.trim()     || '';

    /* Basic validation */
    if (!name || !email || !msg) {
      showNotice(
        currentLang === 'ko'
          ? '⚠️ 이름, 이메일, 메시지는 필수 항목입니다.'
          : '⚠️ Name, email, and message are required.',
        'error'
      );
      return;
    }
    if (!isValidEmail(email)) {
      showNotice(
        currentLang === 'ko'
          ? '⚠️ 올바른 이메일 주소를 입력해주세요.'
          : '⚠️ Please enter a valid email address.',
        'error'
      );
      return;
    }

    /* Build mailto link as a graceful fallback (no backend needed) */
    const subject = encodeURIComponent(
      currentLang === 'ko'
        ? `[포트폴리오 문의] ${name}님의 연락`
        : `[Portfolio Inquiry] Message from ${name}`
    );
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}${company ? '\nCompany: ' + company : ''}\n\nMessage:\n${msg}`
    );
    const mailtoHref = `mailto:tnghd262626@naver.com?subject=${subject}&body=${body}`;

    /* Open mail client */
    window.location.href = mailtoHref;

    showNotice(
      currentLang === 'ko'
        ? '✅ 메일 클라이언트가 열렸습니다. 전송 후 완료 버튼을 눌러주세요!'
        : '✅ Mail client opened. Please send the message to complete!',
      'success'
    );

    contactForm.reset();
  });
}

function showNotice(text, type = '') {
  if (!formNotice) return;
  formNotice.textContent = text;
  formNotice.className   = 'form-notice ' + type;
  clearTimeout(formNotice._timer);
  formNotice._timer = setTimeout(() => {
    formNotice.textContent = '';
    formNotice.className   = 'form-notice';
  }, 6000);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* ==========================================================================
   7. SMOOTH SCROLL for all in-page anchor links
   ========================================================================== */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const offset = parseInt(getComputedStyle(document.documentElement)
      .getPropertyValue('--nav-h') || '68', 10);
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ==========================================================================
   8. INITIALISE
   ========================================================================== */
(function init() {
  /* Restore saved language preference */
  let saved = 'ko';
  try { saved = localStorage.getItem('portfolio_lang') || 'ko'; } catch(_) {}

  applyLang(saved);
})();
