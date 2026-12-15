import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');

/** Đọc file .env ở thư mục gốc mà không cần cài thêm thư viện dotenv. */
function loadRootEnv(filePath) {
  const loaded = {};
  if (!existsSync(filePath)) return loaded;

  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key) loaded[key] = value;
  }
  return loaded;
}

const target = process.argv[2];
if (target !== 'backend' && target !== 'frontend') {
  console.error('Cách dùng: node scripts/with-env.mjs <backend|frontend>');
  process.exit(1);
}

const fileEnv = loadRootEnv(envPath);
const env = { ...fileEnv, ...process.env };

// Mặc định cổng 8080 cho Backend và kết nối Frontend tới cổng 8080 nếu .env chưa ghi đè
const backendPort = env.PORT || env.SERVER_PORT || '8080';
env.PORT = backendPort;
env.SERVER_PORT = backendPort;
env.VITE_API_TARGET = env.VITE_API_TARGET || `http://localhost:${backendPort}`;
env.VITE_API_BASE_URL = env.VITE_API_BASE_URL || `http://localhost:${backendPort}/api/v1`;

const isWin = process.platform === 'win32';

const child =
  target === 'backend'
    ? spawn(
        isWin ? 'mvnw.cmd' : './mvnw',
        ['spring-boot:run', `-Dspring-boot.run.arguments=--server.port=${backendPort}`],
        {
          cwd: path.join(rootDir, 'backend'),
          env,
          stdio: 'inherit',
          shell: isWin,
        },
      )
    : spawn(
        isWin ? 'npm.cmd' : 'npm',
        ['run', 'dev', '--', '--port', '5173'],
        {
          cwd: path.join(rootDir, 'frontend'),
          env,
          stdio: 'inherit',
          shell: isWin,
        },
      );

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});

