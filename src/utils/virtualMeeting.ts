import { getConferenceProvider } from '@utils/format';

/** What the meeting detail page can show as separate, copyable rows for an online meeting. */
export interface JoinDetails {
  /** Zoom meeting ID, digits only. */
  meetingId?: string;
  passcode?: string;
  /** The free-text `virtual_meeting_additional_info`, untouched, when it isn't fully understood. */
  info?: string;
}

// Wording used by server admins and by Zoom's own invitations, in the widget's languages.
const PASSCODE_LABELS = [
  '(?:meeting |zoom )?pass ?(?:code|word)',
  'pwd?',
  'codice(?: di accesso)?',
  'c[óo]digo(?: de acceso| de acesso)?',
  'contraseña',
  'clave(?: de acceso)?',
  'senha(?: de acesso)?',
  'mot de passe',
  'code secret',
  'passwort',
  'kennwort',
  'kenncode',
  'adgangskode',
  'lösenord',
  'lösenkod',
  'salasana',
  'tunnuskoodi',
  'hasło',
  'kod dostępu',
  'пароль',
  'код доступа',
  'κωδικός(?: πρόσβασης)?',
  'رمز(?: عبور)?',
  'パスコード',
  'パスワード'
].join('|');

const ID_LABELS = ['(?:zoom )?(?:meeting[ -])?id', 'id (?:della )?riunione', 'id (?:de (?:la )?|da )?(?:reuni[óo]n|reunião|réunion)', 'идентификатор(?: конференции)?', 'ミーティングid'].join('|');

// The whole text has to be "[ID: digits] [passcode: token]" — one leftover word and it isn't a match.
const ADDITIONAL_INFO = new RegExp(
  String.raw`^(?:(?:${ID_LABELS})\s*[:：]?\s*(?<id>\d[\d -]{7,13}\d))?[\s,;|/–—-]*(?:(?:${PASSCODE_LABELS})(?<sep>\s*[:：=]\s*|\s+)(?<passcode>[\p{L}\p{N}@#$%&*_+=!-]+))?$`,
  'iu'
);

function zoomIdFromLink(link: string): string | undefined {
  if (getConferenceProvider(link) !== 'Zoom') return undefined;
  return /^\/j\/(\d{9,11})\/?$/.exec(new URL(link).pathname)?.[1];
}

/**
 * Splits an online meeting's link and free-text info into a meeting ID and a passcode.
 *
 * `virtual_meeting_additional_info` is free text, so it is only split when all of it is
 * recognized. Otherwise it comes back whole in `info`: showing the text as entered is
 * always right, showing a wrong passcode is not.
 */
export function parseJoinDetails(link: string, additionalInfo?: string): JoinDetails {
  const linkId = zoomIdFromLink(link);
  const info = additionalInfo?.trim();
  if (!info) return { meetingId: linkId };

  const unparsed = { meetingId: linkId, info };
  const { id, sep, passcode } = ADDITIONAL_INFO.exec(info)?.groups ?? {};
  if (!id && !passcode) return unparsed;

  // "Password required" reads like "Password 1234": without a colon, only trust a token with a digit in it.
  if (passcode && !sep?.trim() && !/\d/.test(passcode)) return unparsed;

  const textId = id?.replace(/\D/g, '');
  if (textId && (textId.length < 9 || textId.length > 11 || getConferenceProvider(link) !== 'Zoom' || (linkId && linkId !== textId))) return unparsed;

  return { meetingId: linkId ?? textId, passcode };
}

/** Groups a Zoom meeting ID the way Zoom prints it: `12345678901` → `123 4567 8901`. */
export function formatMeetingId(id: string): string {
  return id.replace(id.length === 11 ? /^(\d{3})(\d{4})(\d{4})$/ : /^(\d{3})(\d{3})(\d{3,4})$/, '$1 $2 $3');
}
