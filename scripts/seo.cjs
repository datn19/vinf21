const fs = require('node:fs');
const path = require('node:path');

const origin = 'https://vinf21.vercel.app/';
const image = 'assets/home/hinh-anh-he-sinh-thai-toan-dien-desktop-0210.webp';
const homeTitle = 'VINf21 – Khám phá thế giới xe điện';
const summary = 'Nền tảng mô phỏng hệ sinh thái xe điện VinFast, tích hợp tra cứu, so sánh xe và các dịch vụ trực tuyến. Sản phẩm phục vụ mục đích học tập.';
const disclaimer = 'Không phải website chính thức của VinFast.';
const pageTitles = {
  about: 'Giới thiệu VinFast',
  accessories: 'Phụ kiện xe',
  accessory: 'Chi tiết phụ kiện',
  maintenance: 'Bảo dưỡng ô tô',
  reference: 'Thông tin tham khảo',
  repair: 'Sửa chữa ô tô',
  rescue: 'Cứu hộ ô tô',
  'scooter-battery': 'Pin xe máy điện',
  'scooter-warranty': 'Bảo hành xe máy điện',
  'service-booking': 'Đăng ký bảo dưỡng',
  vf3: 'VF 3',
  vf5: 'VF 5',
  vingroup: 'Về Vingroup',
  viper: 'Viper',
};
const attribute = (value) => value
  .replace(/&(?!#\d+;|#x[\da-f]+;|[a-z]+;)/gi, '&amp;')
  .replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function seoMarkup(html, file) {
  const home = file === 'index.html';
  const missing = file === '404.html';
  const canonical = new URL(home ? '' : file, origin).href;
  const pageTitle = pageTitles[path.basename(file, '.html')];
  const title = home ? homeTitle : pageTitle
    ? pageTitle + ' — VinFast mô phỏng'
    : html.match(/<title>([^<]+)<\/title>/i)?.[1].trim().replace(/\s+/g, ' ');
  if (!title) throw new Error('Missing page title: ' + file);
  return html.replace(/<head>([\s\S]*?)<\/head>/i, (_, head) => {
    const description = /<meta\s+name="description"\s+content="([^"]*)"\s*\/?>/i;
    const old = head.match(description)?.[1];
    const base = home || !old || /HTML5|CSS3|JavaScript thuần/i.test(old)
      ? (home ? summary : title.split(' — ')[0] + '. ' + summary)
      : old;
    const social = !/không phải website chính thức/i.test(base)
      ? base + ' ' + disclaimer : base;
    const meta = (kind, key, value) => `    <meta ${kind}="${key}" content="${attribute(value)}" />`;
    const tags = [
      meta('name', 'description', home ? summary : social),
      ...(missing ? [meta('name', 'robots', 'noindex')] : [`    <link rel="canonical" href="${canonical}" />`]),
      ...Object.entries({
        type: 'website', site_name: 'VINf21', locale: 'vi_VN', title,
        description: social, url: canonical, image: new URL(image, origin).href,
        'image:alt': 'Hệ sinh thái xe điện trong dự án VINf21',
      }).map(([key, value]) => meta('property', 'og:' + key, value)),
      ...Object.entries({
        card: 'summary_large_image', title, description: social,
        image: new URL(image, origin).href,
        'image:alt': 'Hệ sinh thái xe điện trong dự án VINf21',
      }).map(([key, value]) => meta('name', 'twitter:' + key, value)),
    ].join('\n');
    const newline = head.includes('\r\n') ? '\r\n' : '\n';
    head = head.replace(/^[ \t]*<(?:meta\s+(?:property|name)="(?:og:[^"]+|twitter:[^"]+|description|robots)"|link\s+rel="canonical")[\s\S]*?>\r?\n/gim, '');
    return '<head>' + head.replace(/<title>[^<]+<\/title>/i, () =>
      '<title>' + title + '</title>' + newline + tags.replaceAll('\n', newline),
    ) + '</head>';
  });
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  const pages = ['index.html', '404.html', ...fs.readdirSync(path.join(root, 'pages'))
    .filter((file) => file.endsWith('.html')).map((file) => 'pages/' + file)];
  for (const file of pages) {
    const target = path.join(root, file);
    const html = fs.readFileSync(target, 'utf8');
    const updated = seoMarkup(html, file);
    if (updated !== html) fs.writeFileSync(target, updated);
  }
}

module.exports = { seoMarkup };
