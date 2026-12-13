import express from 'express';
import { fileURLToPath } from 'node:url';
import { access } from 'node:fs/promises';

const root = new URL('../../dist/', import.meta.url);
await access(new URL('.vinf-generated', root));
const app = express();
app.disable('x-powered-by');
app.use(
  express.static(fileURLToPath(root), { dotfiles: 'deny', redirect: false }),
);
const port = Number(process.env.PREVIEW_PORT || 5500);
export const server = app.listen(port, '127.0.0.1');
server.once('listening', () =>
  console.log('VINf21 dist · http://127.0.0.1:' + server.address().port),
);
server.once('error', (error) => {
  console.error(
    ['EADDRINUSE', 'EACCES'].includes(error.code)
      ? 'Check permissions and stop other listeners on port ' + port + ' first.'
      : 'Preview unavailable.',
  );
  process.exitCode = 1;
});
