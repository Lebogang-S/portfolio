'use strict';

// Optional: paste a form service URL here (for example from Formspree) to send
// messages directly from the site. While empty, the form opens the visitor's
// email application instead.
const FORM_ENDPOINT = '';
const EMAIL = 'gurusebela@gmail.com';

/* Missing photographs: remove the image so the placeholder behind it shows */
document.querySelectorAll('.photo img').forEach((img) => {
  const placeholder = img.parentElement.querySelector('.photo-placeholder');
  const loaded = () => placeholder.setAttribute('aria-hidden', 'true');
  const missing = () => img.remove();
  if (img.complete && img.getAttribute('src')) {
    if (img.naturalWidth) loaded();
    else if (img.loading !== 'lazy') missing();
  }
  img.addEventListener('load', loaded);
  img.addEventListener('error', missing);
});

/* Mobile menu */
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('site-nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
});
document.addEventListener('click', (e) => { if (!e.target.closest('.site-header')) setMenu(false); });
window.matchMedia('(min-width: 1100px)').addEventListener('change', () => setMenu(false));

/* Active navigation link */
const links = [...nav.querySelectorAll('a')];
const sections = links.map((a) => document.querySelector(a.hash));

function updateActive() {
  const line = window.innerHeight * 0.35;
  let current = 0;
  sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= line) current = i; });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = sections.length - 1;
  links.forEach((a, i) => {
    if (i === current) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateActive, { passive: true });
window.addEventListener('resize', updateActive);
updateActive();

/* Scroll reveal */
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05 });
  reveals.forEach((el) => observer.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('visible'));
}

/* CV links: show a helpful message if the PDF has not been uploaded */
const toast = document.getElementById('toast');
let toastTimer;
if (location.protocol.startsWith('http')) {
  const cvLinks = document.querySelectorAll('[data-cv]');
  fetch(cvLinks[0].getAttribute('href'), { method: 'HEAD' })
    .then((response) => {
      if (response.status !== 404) return;
      cvLinks.forEach((link) => link.addEventListener('click', (e) => {
        e.preventDefault();
        toast.textContent = `The CV is not available for download yet. Please request it at ${EMAIL}.`;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.hidden = true; }, 6000);
      }));
    })
    .catch(() => {}); // Offline: leave the normal link in place
}

/* Contact form */
const form = document.getElementById('contact-form');
const status = document.getElementById('form-status');
const submit = form.querySelector('button[type="submit"]');
const fields = [...form.querySelectorAll('input, textarea')];
form.noValidate = true;

if (FORM_ENDPOINT) {
  submit.textContent = 'Send message';
  status.textContent = '';
}

function validate(field) {
  const value = field.value.trim();
  const label = field.labels[0].textContent.toLowerCase();
  let message = '';
  if (!value) message = `Please enter your ${label}.`;
  else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) message = 'Please enter a valid email address.';
  else if (field.minLength > 0 && value.length < field.minLength) message = `Please use at least ${field.minLength} characters.`;
  field.setAttribute('aria-invalid', String(Boolean(message)));
  document.getElementById(`${field.id}-error`).textContent = message;
  return !message;
}

fields.forEach((field) => {
  field.addEventListener('blur', () => { if (field.value) validate(field); });
  field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') validate(field); });
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const invalid = fields.filter((field) => !validate(field));
  if (invalid.length) {
    status.textContent = 'Please correct the highlighted fields.';
    invalid[0].focus();
    return;
  }
  const data = Object.fromEntries(fields.map((f) => [f.name, f.value.trim()]));

  if (!FORM_ENDPOINT) {
    const body = `${data.message}\n\nFrom: ${data.name}\nReply to: ${data.email}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = `Your message has not been sent yet. Press send in your email application. If nothing opened, email ${EMAIL} directly.`;
    return;
  }

  submit.disabled = true;
  status.textContent = 'Sending...';
  try {
    const response = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    form.reset();
    status.textContent = 'Thank you. Your message has been sent.';
  } catch {
    status.textContent = `The message could not be sent. Please email ${EMAIL} directly.`;
  } finally {
    submit.disabled = false;
  }
});

document.getElementById('year').textContent = new Date().getFullYear();
