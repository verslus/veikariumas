// npm start – miestas šiame kompiuteryje, be prisijungimo.   npm run pavyzdys – išgalvotas miestas.
import fs from 'node:fs'; import path from 'node:path'; import net from 'node:net'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const CIA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), savas = path.join(CIA, 'duomenys'), yra = fs.existsSync(path.join(savas, 'projektai.json')), pav = process.argv.includes('--pavyzdys') || !yra;
if (+process.versions.node.split('.')[0] < 20) { console.error(`Reikia Node 20 ar naujesnio (dabar ${process.versions.node}).`); process.exit(1); }
if (pav) { process.env.DATA = path.join(CIA, '.talpykla/pavyzdys'); (await import('./pavyzdys.mjs')).pavyzdys(process.env.DATA); console.log(yra ? 'Išgalvotas miestas.' : 'Savų duomenų dar nėra, todėl rodomas išgalvotas miestas. Savo projektus surenka: npm run rinkti'); }
let port = +(process.env.PORT || 8842); const laisvas = p => new Promise(k => { const s = net.createServer().once('error', () => k(false)).once('listening', () => s.close(() => k(true))).listen(p, '127.0.0.1'); }); while (!await laisvas(port)) port++;
process.env.PORT = port; process.env.VEIK_VIETINIS = '1'; await import('./server.mjs'); const u = `http://localhost:${port}/`; console.log(u);
if (process.platform === 'darwin' && process.stdout.isTTY && !process.env.BE_NARSYKLES) spawn('open', [u], { stdio: 'ignore', detached: true }).unref();
