/**
 * Google Analytics 4, only with the reader's consent. Google's tag isn't even
 * requested before that, so nothing is stored or sent ("basic" consent mode).
 *
 * The answer comes from Google's own consent message, which the AdSense tag
 * serves. It must ask about statistics: AdSense › Privacidad y mensajes ›
 * settings of the European regulations card › "Habilitar el modo de
 * consentimiento para fines analíticos". While that is off the status is NOT_CONFIGURED and Analytics never loads,
 * for anyone: no answer is never taken as a yes.
 */
import { GA_ID } from '@/lib/analytics';
import { CONSENT_STATUS, type ConsentWindow } from '@/types/googlefc';

const w = window as unknown as ConsentWindow & { dataLayer?: unknown[] } & Record<`ga-disable-${string}`, boolean>;

let loaded = false;

function start() {
  w[`ga-disable-${GA_ID}`] = false;
  if (loaded) return;
  loaded = true;

  const dataLayer = (w.dataLayer ??= []);
  // Google's tag only reads `arguments` objects from the queue, not arrays.
  function gtag(..._args: unknown[]) {
    dataLayer.push(arguments);
  }
  gtag('js', new Date());
  // Statistics only, as the privacy policy says: no ad audiences or profiles.
  gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(script);
}

/** Stops sending and removes the cookies, including any the old site left without asking. */
function stop() {
  w[`ga-disable-${GA_ID}`] = true;
  const names = document.cookie.split('; ').map((cookie) => cookie.split('=')[0]);
  // Analytics sets them on the widest domain the browser accepts: clear each level.
  const labels = location.hostname.split('.');
  const domains = labels.map((_, i) => `; domain=.${labels.slice(i).join('.')}`);
  for (const name of names.filter((n) => n === '_ga' || n.startsWith('_ga_'))) {
    for (const domain of ['', ...domains]) document.cookie = `${name}=; max-age=0; path=/${domain}`;
  }
}

function apply() {
  const status = w.googlefc?.getGoogleConsentModeValues?.().analyticsStoragePurposeConsentStatus;
  if (status === CONSENT_STATUS.GRANTED || status === CONSENT_STATUS.NOT_APPLICABLE) start();
  else stop();
}

/** Read through the queue each time: Google's script replaces it when the message is reopened. */
const applyWhenReady = () => w.googlefc?.callbackQueue?.push({ CONSENT_MODE_DATA_READY: apply });

const googlefc = (w.googlefc ??= {});
googlefc.callbackQueue ??= [];
applyWhenReady();
googlefc.callbackQueue.push({
  // The footer's "Configurar cookies" reopens the message, so the answer can change on the page.
  CONSENT_API_READY: () =>
    w.__tcfapi?.('addEventListener', 2, (data, ok) => {
      if (!ok) return;
      if (data?.eventStatus === 'cmpuishown') stop();
      else applyWhenReady();
    }),
});
