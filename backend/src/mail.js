import nodemailer from 'nodemailer';
import { mailQuota } from './limits.js';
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
  const index = Math.max(0, ['vi', 'en', 'fr', 'de'].indexOf(language));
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
    v.address,
    !v.address?.includes(v.province) && v.province,
    v.serviceVerified === false &&
      [
        'Dịch vụ tại địa điểm này chưa được xác minh.',
        'Service at this location is unverified.',
        'Service non vérifié à cette adresse.',
        'Service an diesem Standort nicht verifiziert.',
      ][index],
    v.service &&
      {
        maintenance: ['Bảo dưỡng', 'Maintenance', 'Entretien', 'Wartung'],
        repair: ['Sửa chữa', 'Repair', 'Réparation', 'Reparatur'],
        'battery-check': [
          'Kiểm tra pin',
          'Battery check',
          'Contrôle de batterie',
          'Batterieprüfung',
        ],
      }[v.service]?.[index],
    item.status &&
      {
        pending: ['Chờ xác nhận', 'Pending', 'En attente', 'Ausstehend'],
        cancelled: ['Đã hủy', 'Cancelled', 'Annulé', 'Storniert'],
      }[item.status]?.[index],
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

export const gmailSender = 'vinf21.notification@gmail.com';

export function createGmailTransport() {
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
  if (!/^[a-zA-Z0-9]{16}$/.test(pass || '')) return null;
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: gmailSender, pass },
    dnsTimeout: 4000,
    connectionTimeout: 4000,
    greetingTimeout: 4000,
    socketTimeout: 6000,
  });
}

export async function notify(
  req,
  event,
  item,
  createTransport = createGmailTransport,
  takeMailQuota = mailQuota,
) {
  const user = req.firebaseUser;
  if (!user.email || user.email_verified !== true) return 'unverified';
  if (process.env.MAIL_MODE !== 'live') return 'disabled';
  try {
    const transport = createTransport();
    if (!transport) return 'unconfigured';
    if (!(await takeMailQuota(user.uid, event))) return 'rate-limited';
    const key = createHash('sha256')
      .update([event, user.uid, item?._id].join(':'))
      .digest('hex');
    const info = await transport.sendMail({
      from: { name: 'VINf21', address: gmailSender },
      to: { address: user.email },
      messageId: '<' + key + '@gmail.com>',
      ...template(event, req.get('X-Site-Language'), item),
    });
    return info.accepted.length ? 'accepted' : 'failed';
  } catch (error) {
    const code = error?.code;
    const known = [
      'EAUTH',
      'EENVELOPE',
      'EMESSAGE',
      'ETIMEDOUT',
      'ECONNECTION',
      'EDNS',
    ];
    console.warn('Gmail SMTP', known.includes(code) ? code : 'unavailable');
    if (code === 'EAUTH') return 'forbidden';
    if (code === 'EENVELOPE') return 'failed';
    return 'unknown';
  }
}
