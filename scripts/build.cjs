const fs = require('node:fs/promises');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { build, transform } = require('esbuild');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const stamp = '.vinf-generated';
const scriptSource = /(<script\b[^>]*\bsrc=")([^"]+\.js)(")/g;
const styleSource = /(<link\b[^>]*\bhref=")([^"]+\.css)(")/g;
const local = (value) => !/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(value);
const resolve = (file, url) =>
  path.posix.normalize(path.posix.join(path.posix.dirname(file), url));

function relative(file, target) {
  const url = path.posix.relative(path.posix.dirname(file), target);
  return url.startsWith('.') ? url : './' + url;
}

const lineupMedia = /^assets\/model-preview\/(?:vf5-green|rasad|sadie)\/[a-z0-9-]+\.webp$/;
function publicFiles() {
  // Vercel can supply a source archive without Git metadata.
  const paths = process.env.VERCEL === '1' ? [
    'index.html','404.html',...['pages','assets','css','data','locales'].flatMap(dir =>
      require('node:fs').readdirSync(path.join(root,dir), {recursive:true,withFileTypes:true})
      .filter(entry => entry.isFile()).map(entry => path.relative(root,path.join(entry.parentPath,entry.name)).split(path.sep).join('/')))
  ].join('\0') : execFileSync(
    'git',
    [
      'ls-files',
      '-z',
      '--cached',
      '--others',
      '--exclude-standard',
      '--',
      'index.html',
      '404.html',
      'pages',
      'assets',
      'css',
      'data',
      'locales',
    ],
    { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
  );
  return [...new Set(paths.split('\0').filter(Boolean))].filter(
    (file) =>
      !/(?:^|\/)(?:\.env|[^/]*(?:firebase-adminsdk|service-account))|\.(?:pem|key|p12)$/i.test(file) &&
      file !== 'data/package.json' &&
      file !== 'assets/models/lux-a20.glb' &&
      (!file.startsWith('assets/model-preview/') || lineupMedia.test(file)) &&
      !file.startsWith('locales/drafts/') &&
      file !== 'locales/coverage-provenance.json' &&
      !file.endsWith('.md'),
  );
}

async function generate(staging) {
  const files = publicFiles();
  // Keep the Hobby CLI upload small. Ship the identical video in dist.
  const intro = 'assets/videos/vinfast-intro2.mp4';
  if (process.env.VERCEL === '1' && !files.includes(intro)) {
    const video = await fetch('https://datn19.github.io/vinf21/' + intro, {
      signal: AbortSignal.timeout(60000),
      redirect: 'error',
    });
    if (!video.ok) throw Error('Intro download failed: ' + video.status);
    const bytes = Buffer.from(await video.arrayBuffer());
    const sha = require('node:crypto').createHash('sha256').update(bytes).digest('hex');
    if (sha !== '22fd0745f6ae6c14de62a87135adb8ebdb83f496a3efa864cf864ae4ad2e9458')
      throw Error('Unexpected intro checksum');
    const dest = path.join(staging, intro);
    await fs.mkdir(path.dirname(dest), {recursive: true});
    await fs.writeFile(dest, bytes);
  }
  const pages = files.filter(
    (file) =>
      /^(?:pages\/|index\.html$|404\.html$)/.test(file) &&
      file.endsWith('.html'),
  );
  const markup = new Map();
  const entries = new Set();
  for (const file of pages) {
    const html = await fs.readFile(path.join(root, file), 'utf8');
    markup.set(file, html);
    for (const [, , url] of html.matchAll(scriptSource)) {
      if (local(url)) entries.add(resolve(file, url));
    }
  }

  // Flat chunks preserve the directory that import.meta.url uses to find the site root.
  const { metafile } = await build({
    absWorkingDir: root,
    entryPoints: [...entries],
    outdir: path.join(staging, 'js'),
    bundle: true,
    splitting: true,
    format: 'esm',
    target: 'es2022',
    minify: true,
    entryNames: '[name]-[hash]',
    chunkNames: '[name]-[hash]',
    define: {
      __VINF_PUBLIC_BUILD__: 'true',
      __VINF_LINEUP_MEDIA__: JSON.stringify(files.filter(file => lineupMedia.test(file))),
    },
    metafile: true,
  });
  const scripts = new Map();
  for (const [file, { entryPoint }] of Object.entries(metafile.outputs)) {
    if (!entries.has(entryPoint)) continue;
    scripts.set(
      entryPoint,
      path
        .relative(staging, path.resolve(root, file))
        .split(path.sep)
        .join('/'),
    );
  }

  const styles = new Map();
  let cssBytes = 0;
  for (const file of files) {
    if (!file.startsWith('css/') || !file.endsWith('.css')) continue;
    const raw = await fs.readFile(path.join(root, file), 'utf8');
    const { code } = await transform(raw, {
      loader: 'css',
      minify: true,
      sourcefile: file,
    });
    const hash = require('node:crypto')
      .createHash('sha256')
      .update(code)
      .digest('hex')
      .slice(0, 12);
    const target = file.replace(/\.css$/, '-' + hash + '.css');
    styles.set(file, target);
    await fs.mkdir(path.dirname(path.join(staging, target)), {
      recursive: true,
    });
    await fs.writeFile(path.join(staging, target), code);
    cssBytes += Buffer.byteLength(code);
  }

  for (const file of files) {
    const target = path.join(staging, file);
    if (markup.has(file)) {
      let html = markup.get(file);
      for (const [pattern, names] of [
        [scriptSource, scripts],
        [styleSource, styles],
      ]) {
        html = html.replace(pattern, (match, before, url, after) => {
          if (!local(url)) return match;
          const generated = names.get(resolve(file, url));
          return generated ? before + relative(file, generated) + after : match;
        });
      }
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, html);
    } else if (
      !styles.has(file) &&
      (!file.endsWith('.js') || file.startsWith('assets/'))
    ) {
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.copyFile(path.join(root, file), target);
    }
  }
  await fs.writeFile(path.join(staging, '.nojekyll'), '');
  await fs.writeFile(
    path.join(staging, stamp),
    'Generated by scripts/build.cjs\n',
  );
  return {
    pages: pages.length,
    javascript: Object.values(metafile.outputs).reduce(
      (bytes, item) => bytes + item.bytes,
      0,
    ),
    css: cssBytes,
  };
}

async function existingBuild() {
  const info = await fs.lstat(output).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!info) return false;
  if (
    !info.isDirectory() ||
    info.isSymbolicLink() ||
    !(
      await fs.readFile(path.join(output, stamp), 'utf8').catch(() => '')
    ).startsWith('Generated by scripts/build.cjs')
  ) {
    throw new Error('dist exists and is not a generated VinFast build.');
  }
  return true;
}

async function main() {
  const replace = await existingBuild();
  const staging = await fs.mkdtemp(path.join(root, '.vinf-build-'));
  try {
    const stats = await generate(staging);
    // Replace only an output directory recognized by existingBuild().
    if (replace) await fs.rm(output, { recursive: true });
    try {
      await fs.mkdir(output);
      await fs.cp(staging, output, {
        recursive: true,
        filter: (source) => path.basename(source) !== stamp,
      });
      await fs.copyFile(path.join(staging, stamp), path.join(output, stamp));
    } catch (error) {
      if (error.code !== 'EEXIST')
        await fs.rm(output, { recursive: true, force: true });
      throw error;
    }
    console.log('Built dist/', stats);
  } finally {
    // mkdtemp creates this path directly inside the workspace.
    await fs.rm(staging, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
