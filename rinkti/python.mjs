// Randa šiame kompiuteryje Python 3.9+ ir paleidžia rinkti/<vardas>.py: „Mac“ jis vadinasi python3, „Windows“ – py arba python.
//   node rinkti/python.mjs surinkti        node rinkti/python.mjs nustatymai --sukurti <aplankas> --miestas "Vardas"
import { spawnSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const WIN = process.platform === 'win32', [vardas, ...arg] = process.argv.slice(2), F = path.join(path.dirname(fileURLToPath(import.meta.url)), `${vardas}.py`);
const tinka = ([k, ...a]) => spawnSync(k, [...a, '-c', 'import sys; sys.exit(sys.version_info < (3, 9))'], { stdio: 'ignore', windowsHide: true }).status === 0;
const py = (WIN ? [['py', '-3'], ['python'], ['python3']] : [['python3'], ['python']]).find(tinka);
if (!py) { console.error(`Reikia Python 3.9 ar naujesnio.${WIN ? ' Įdiegti: winget install -e --id Python.Python.3.13 (tada atverk terminalą iš naujo).' : ''}`); process.exit(1); }
process.exit(spawnSync(py[0], [...py.slice(1), F, ...arg], { stdio: 'inherit' }).status ?? 1);
