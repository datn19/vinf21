import { reference } from './reference.js';
import { createHash } from 'node:crypto';
const copy = {
  vi: [
    'Chào mừng đến với VINf21',
    'Đã đăng ký lái thử',
    'Đã hủy đăng ký lái thử',
    'Đã lưu đơn đặt xe',
    'Đã hủy đơn đặt xe',
    'Mô phỏng học tập, không phải giao dịch hoặc lịch hẹn chính thức với VinFast.',
    'Mã',
    'Ngày dự kiến',
  ],
  en: [
    'Welcome to VINf21',
    'Test drive registered',
    'Test drive cancelled',
    'Order saved',
    'Order cancelled',
    'Student simulation. This is not an official VinFast transaction or appointment.',
    'Reference',
    'Requested date',
  ],
  fr: [
    'Bienvenue sur VINf21',
    'Essai enregistré',
    'Essai annulé',
    'Commande enregistrée',
    'Commande annulée',
    'Simulation étudiante sans transaction ni rendez-vous officiel avec VinFast.',
    'Référence',
    'Date prévue',
  ],
  de: [
    'Willkommen bei VINf21',
    'Probefahrt angemeldet',
    'Probefahrt storniert',
    'Bestellung gespeichert',
    'Bestellung storniert',
    'Studienprojekt ohne offiziellen Kauf oder Termin bei VinFast.',
    'Referenz',
    'Wunschtermin',
  ],
};
const additional = {
  vi: [
    'Đã lưu lịch bảo dưỡng',
    'Đã hủy lịch bảo dưỡng',
    'Đã lưu đơn phụ kiện',
    'Đã hủy đơn phụ kiện',
  ],
  en: [
    'Service booking saved',
    'Service booking cancelled',
    'Accessory order saved',
    'Accessory order cancelled',
  ],
  fr: [
    'Entretien enregistré',
    'Entretien annulé',
    'Commande d’accessoires enregistrée',
    'Commande d’accessoires annulée',
  ],
  de: [
    'Wartung gebucht',
    'Wartung storniert',
    'Zubehörbestellung gespeichert',
    'Zubehörbestellung storniert',
  ],
};
const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
export function template(event, language, item = {}) {
  const words = Object.hasOwn(copy, language) ? copy[language] : copy.vi;
  const extra =
    additional[Object.hasOwn(additional, language) ? language : 'vi'][
      [
        'service-bookings',
        'service-bookings-cancel',
        'accessory-orders',
        'accessory-orders-cancel',
      ].indexOf(event)
    ];
  const subject =
    extra ||
    words[
      [
        'welcome',
        'test-drives',
        'test-drives-cancel',
        'orders',
        'orders-cancel',
      ].indexOf(event)
    ];
  const v = item.vehicleSnapshot || {};
  const lines = [
    subject,
    item._id && words[6] + ' · ' + reference(item),
    v.name,
    v.variant,
    v.color,
    v.accessory,
    ...(v.items || []).map((item) => item.name + ' × ' + item.quantity),
    v.showroom,
    v.date && words[7] + ' · ' + v.date,
    item.priceSnapshot &&
      item.priceSnapshot.amount.toLocaleString(language) + ' VND',
    words[5],
  ].filter(Boolean);
  return {
    subject,
    text: lines.join('\n'),
    html:
      '<div style="font:16px/1.6 Arial;color:#132641;max-width:520px;padding:22px;margin:auto;border-top:4px solid #1464f4;overflow-wrap:anywhere"><b style="color:#1464f4">VINf21</b><h2>' +
      escape(subject) +
      '</h2>' +
      lines
        .slice(1)
        .map((s) => '<p>' + escape(s) + '</p>')
        .join('') +
      '</div>',
  };
}
export async function notify(req, event, item) {
  const user = req.firebaseUser;
  if (
    !user.email ||
    user.email_verified !== true ||
    process.env.MAIL_MODE !== 'live' ||
    !process.env.RESEND_API_KEY ||
    !process.env.MAIL_FROM
  )
    return 'skipped';
  try {
    const lang = req.get('X-Site-Language') || 'vi';
    const key = createHash('sha256')
      .update([event, user.uid, item?._id].join(':'))
      .digest('hex');
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(4000),
      headers: {
        Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
        'Content-Type': 'application/json',
        'Idempotency-Key': key,
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [user.email],
        ...template(event, lang, item),
      }),
    });
    return response.ok ? 'accepted' : 'failed';
  } catch {
    return 'failed';
  }
}
