/**
 * The contact form (ContactForm.astro): checks the fields, runs the captcha
 * (Cloudflare Turnstile) and posts to Contact Form 7's endpoint in WordPress,
 * which verifies the captcha and sends the email. Only /contacto/ loads this.
 *
 * Whatever goes wrong, what the reader typed stays in the form.
 */

interface Turnstile {
  render(element: HTMLElement, options: Record<string, unknown>): string | undefined;
  reset(widgetId: string): void;
}

/** What Contact Form 7 answers (includes/rest-api.php, `create_feedback`). */
interface Feedback {
  status: 'mail_sent' | 'mail_failed' | 'validation_failed' | 'acceptance_missing' | 'spam' | 'aborted' | string;
  invalid_fields?: { field: string; message: string }[];
}

type Field = HTMLInputElement | HTMLTextAreaElement;

const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

const MESSAGES = {
  captchaPending: 'Falta la comprobación de seguridad. Espera a que termine y vuelve a pulsar «Enviar».',
  captchaBlocked:
    'No se ha podido cargar la comprobación de seguridad. Revisa tu conexión o desactiva el bloqueador de anuncios en esta página y vuelve a cargarla.',
  spam: 'No hemos podido comprobar que el mensaje lo envía una persona. Espera a que termine la comprobación de seguridad y vuelve a intentarlo.',
  failed: 'No se ha podido enviar el mensaje. Lo que has escrito sigue aquí: vuelve a intentarlo dentro de unos minutos.',
};

function setup(form: HTMLFormElement) {
  const fields = [...form.querySelectorAll<Field>('[aria-describedby]')];
  const captcha = form.querySelector<HTMLElement>('[data-captcha]')!;
  const formError = form.querySelector<HTMLElement>('[data-form-error]')!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const sent = form.parentElement!.querySelector<HTMLElement>('[data-form-sent]')!;

  let token = '';
  let widgetId: string | undefined;
  let blocked = false;
  let sending = false;

  // Our own messages, in Spanish whatever the browser's language, tied to their fields.
  form.noValidate = true;

  function showError(field: Field, message: string) {
    const error = document.getElementById(field.getAttribute('aria-describedby')!)!;
    error.textContent = message;
    error.hidden = !message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  function check(field: Field): string {
    const { validity, dataset } = field;
    // A message of only spaces passes the browser's check, not WordPress's.
    if (validity.valueMissing || (field.required && !field.value.trim())) return dataset.required ?? '';
    return validity.valid ? '' : (dataset.invalid ?? field.validationMessage);
  }

  const focusFirstError = () => fields.find((field) => field.hasAttribute('aria-invalid'))?.focus();

  // Fields are checked on submit; after that, an error goes away as soon as it is fixed.
  for (const field of fields) {
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid')) showError(field, check(field));
    });
  }

  function loadCaptcha() {
    const script = document.createElement('script');
    script.src = TURNSTILE_URL;
    script.async = true;
    script.onerror = () => {
      blocked = true;
      formError.textContent = MESSAGES.captchaBlocked;
    };
    script.onload = () => {
      const { turnstile } = window as unknown as { turnstile: Turnstile };
      widgetId = turnstile.render(captcha, {
        sitekey: form.dataset.sitekey,
        language: 'es',
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        // The flexible box can't go under 300px, which overflows a 320px screen.
        size: captcha.clientWidth < 300 ? 'compact' : 'flexible',
        // The token goes in the request from here, not in a field of its own.
        'response-field': false,
        callback: (value: string) => {
          token = value;
          if (formError.textContent === MESSAGES.captchaPending) formError.textContent = '';
        },
        'expired-callback': () => (token = ''),
        'error-callback': () => (token = ''),
      });
    };
    document.head.append(script);
  }

  /** A token works once, so every failed attempt needs a new one. */
  function resetCaptcha() {
    token = '';
    if (widgetId) (window as unknown as { turnstile: Turnstile }).turnstile.reset(widgetId);
  }

  async function send(): Promise<Feedback> {
    const body = new FormData(form);
    body.set('_wpcf7_turnstile_response', token);
    // The endpoint is WordPress's, on another origin in staging and after the
    // move to wp.; it allows any, and needs no cookies.
    const response = await fetch(form.action, {
      method: 'POST',
      body,
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    formError.textContent = '';

    for (const field of fields) showError(field, check(field));
    if (fields.some((field) => field.hasAttribute('aria-invalid'))) return focusFirstError();

    if (!token) {
      formError.textContent = blocked ? MESSAGES.captchaBlocked : MESSAGES.captchaPending;
      return;
    }

    // aria-disabled, not disabled, so the button keeps the focus.
    sending = true;
    button.setAttribute('aria-disabled', 'true');
    button.textContent = 'Enviando…';

    try {
      const result = await send();
      if (result.status === 'mail_sent') {
        form.hidden = true;
        sent.hidden = false;
        sent.focus();
        return;
      }
      for (const { field: name, message } of result.invalid_fields ?? []) {
        const field = fields.find((f) => f.name === name);
        if (field) showError(field, message);
      }
      if (fields.some((field) => field.hasAttribute('aria-invalid'))) focusFirstError();
      else formError.textContent = result.status === 'spam' ? MESSAGES.spam : MESSAGES.failed;
    } catch {
      formError.textContent = MESSAGES.failed;
    }

    sending = false;
    button.removeAttribute('aria-disabled');
    button.textContent = 'Enviar';
    resetCaptcha();
  });

  loadCaptcha();
}

document.querySelectorAll<HTMLFormElement>('[data-contact-form]').forEach(setup);
