import { workflow } from './forms.js';
import { paints, extras, quote } from './order-pricing.js';
import { localURL } from './routes.js';
import { money } from '../data/products.js';
import { localizeText as t } from './language.js';
export function shop(main, page) {
  const fields = (f) => ({ color: f.paint.value, accessory: f.extra.value });
  return workflow(main, {
    type: page.id === 'buy-scooter' ? 'scooter' : 'car',
    markup:
      '<label>Màu ngoại thất<select name="paint" required></select></label><img alt="" data-paint>',
    options: '<label>Phụ kiện<select name="extra"></select></label>',
    available: (rows) =>
      rows
        .map((v) => ({
          ...v,
          variants: v.variants.filter(
            (x) => x.price > 0 && paints(v, x.id).length,
          ),
        }))
        .filter((x) => x.variants.length),
    fields,
    colors(f, v) {
      if (!v) return;
      f.paint.replaceChildren(
        ...paints(v, f.variantId.value).map((c) => new Option(c.name, c.name)),
      );
      f.extra.replaceChildren(
        new Option(t('Không'), 'none'),
        ...extras(v).map(
          (a) => new Option(t(a.name) + ' · ' + money(a.price), a.id),
        ),
      );
    },
    preview(f, v, stage) {
      if (!v) return '';
      const variant = v.variants.find((x) => x.id === f.variantId.value);
      const color = paints(v, variant.id).find((c) => c.name === f.paint.value);
      const image = main.querySelector('[data-paint]');
      const url = color.image || variant.image;
      image.hidden = !url;
      if (url) {
        image.src = localURL(url);
        image.alt = v.name + ' · ' + color.name;
      }
      const q = quote(
        v,
        { variantId: variant.id, ...fields(f) },
        f.province.value,
      );
      return [
        color.name,
        stage === 1 && money(q.basePrice + q.paint),
        stage !== 1 && q.accessory && t(q.accessory),
        stage !== 1 &&
          f.province.value &&
          t('Tổng dự kiến') + ' ' + money(q.total),
      ]
        .filter(Boolean)
        .join(' · ');
    },
  });
}
