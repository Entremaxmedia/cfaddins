/* ============================================================================
   FILE: Phone-Validation.js (same code as Phone-Validation-v1.1.0.js)
   PATH: Snippets/CDN/cfaddins/cdn/Phone-Validation.js (source: Snippets/Phone-Validation/)
   CDN:  https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/Phone-Validation.js
         Every order-form footer loads this unversioned file. It is kept in step with the
         current Phone-Validation-v*.js (Keith, 2026-12-11).
   ----------------------------------------------------------------------------
   Phone validator for ClickFunnels Classic order forms. Blocks a bad or fake
   US phone number and saves a good one as +1XXXXXXXXXX.

   Two form layouts:
   - 2-Step form: phone .elS1Phone, "Go To Step #2" button .elButtonStep1.
     Same behavior as Phone-Validation.js (v1.0): the phone is required.
   - 1-Step form (new in v1.1.0): any input[name="phone"], submit button
     a[href="#submit-form"]. A phone CF marks optional (class required0) may be
     left empty; anything typed in it must be a valid number. A required phone
     (class required1) must be valid.
   A page with neither layout (no order form) is left alone.

   REVISION HISTORY
   v1.1.0 (2026-12-10): 1-Step form support. The 1-Step check runs in the
     capture phase on window, so it stops CF's own submit handler. Loads
     safely after DOMContentLoaded, and only once per page.
     Requested-by: MytacticalPromos Support, revisions on ClickUp 86bct98dg
     subtasks (24 1-Step pages across 15 funnels).
   v1.0 (2026-01-30 / 2026-02-03): Phone-Validation.js, 2-Step form only.
============================================================================ */
(function () {
  if (window.__emxPhoneValidation) return;
  window.__emxPhoneValidation = '1.1.0';

  var FAKE_PATTERNS = [
    /^(\d)\1{9}$/,
    /^1234567890$/,
    /^0123456789$/,
    /^9876543210$/,
    /^1234512345$/
  ];

  // Returns an error message, or '' when the number is valid.
  function checkPhone(raw) {
    if (/[a-zA-Z]/.test(raw)) return 'Please enter a valid phone number (no letters)';
    var digits = raw.replace(/\D/g, '');
    var phone = digits.length === 11 && digits.charAt(0) === '1' ? digits.substring(1) : digits;
    if (phone.length !== 10) return 'Please enter a valid 10-digit phone number';
    if (FAKE_PATTERNS.some(function (p) { return p.test(phone); })) return 'Please enter your real phone number';
    if (phone.charAt(0) === '0' || phone.charAt(0) === '1') return 'Please enter a valid phone number';
    return '';
  }

  function toE164(raw) {
    var digits = raw.replace(/\D/g, '');
    if (digits.length === 10) return '+1' + digits;
    if (digits.length === 11 && digits.charAt(0) === '1') return '+1' + digits.substring(1);
    return null;
  }

  function showError(input, message) {
    input.style.border = '2px solid #cc0000';
    input.style.backgroundColor = '#fff0f0';
    alert(message);
    input.focus();
  }

  function clearError(input) {
    input.style.border = '';
    input.style.backgroundColor = '';
  }

  function watchInput(input) {
    if (input.__emxPhoneWatched) return;
    input.__emxPhoneWatched = true;
    input.addEventListener('input', function () { clearError(input); });
    input.addEventListener('blur', function () {
      var e164 = toE164(input.value);
      if (e164) input.value = e164;
    });
  }

  function block(e) {
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  }

  function isVisible(el) {
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  }

  // ---- 2-Step form: unchanged from v1.0 -----------------------------------
  function initTwoStep(phoneInput, step1Button) {
    watchInput(phoneInput);
    step1Button.addEventListener('click', function (e) {
      var msg = checkPhone(phoneInput.value.trim());
      if (msg) { block(e); showError(phoneInput, msg); return false; }
      phoneInput.value = toE164(phoneInput.value);
      clearError(phoneInput);
    });
  }

  // ---- 1-Step form ----------------------------------------------------------
  function initOneStep() {
    var inputs = Array.prototype.slice.call(document.querySelectorAll('input[name="phone"]'));
    inputs.forEach(watchInput);

    window.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('a[href="#submit-form"]') : null;
      if (!btn) return;
      // Re-query: CF can re-render the form after load.
      var phones = Array.prototype.slice.call(document.querySelectorAll('input[name="phone"]'));
      for (var i = 0; i < phones.length; i++) {
        var input = phones[i];
        if (!isVisible(input)) continue;
        var raw = input.value.trim();
        var required = /\brequired1\b/.test(input.className);
        if (!raw && !required) continue;
        var msg = checkPhone(raw);
        if (msg) { block(e); showError(input, msg); return false; }
        input.value = toE164(raw);
        clearError(input);
      }
    }, true);
  }

  function init() {
    var phoneInput = document.querySelector('.elS1Phone');
    var step1Button = document.querySelector('.elButtonStep1');
    if (phoneInput && step1Button) { initTwoStep(phoneInput, step1Button); return; }
    if (document.querySelector('input[name="phone"]') && document.querySelector('a[href="#submit-form"]')) {
      initOneStep();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
