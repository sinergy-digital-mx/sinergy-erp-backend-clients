// Arma el mensaje de commit de cada deploy a partir de lo que realmente entra al commit.
//
// Estructura:
//   🚀 Deploying version 0.0.243 · Ventas, Inventario
//
//   ✨ Qué cambió          (resumen redactado por Claude, si está disponible)
//   📝 Solicitudes          (entradas pendientes de scripts/changelog.json)
//   🧭 Áreas tocadas        (deducidas de las rutas de los archivos)
//   📊 Archivos             (conteo y líneas +/-)
//
//   Build: <buildId>
//
// El resumen con IA usa `claude -p`. Se desactiva con DEPLOY_AI_COMMIT=0.
// Si Claude no está instalado, tarda demasiado o falla, el mensaje sale igual sin esa sección.

const { execFileSync, execSync } = require('child_process');
const os = require('os');
const {
  areaMessage,
  inferModule,
  moduleLabel,
  shouldIgnoreReleasePath,
  stripLeadingModuleLabel,
} = require('./release-notes');

const SUBJECT_MAX = 72;
const AI_TIMEOUT_MS = Number(process.env.DEPLOY_AI_TIMEOUT_MS) || 120000;
const AI_DIFF_MAX_CHARS = 60000;

function git(repoDir, args) {
  return execFileSync('git', args, {
    cwd: repoDir,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function stagedFiles(repoDir) {
  let output = '';
  try {
    output = git(repoDir, ['diff', '--cached', '--numstat', '--no-renames']);
  } catch {
    return [];
  }
  const files = [];
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^(\d+|-)\t(\d+|-)\t(.+)$/);
    if (!match) continue;
    const file = match[3].replace(/\\/g, '/');
    if (shouldIgnoreReleasePath(file)) continue;
    files.push({
      file,
      added: match[1] === '-' ? 0 : Number(match[1]),
      removed: match[2] === '-' ? 0 : Number(match[2]),
    });
  }
  return files;
}

function stagedDiff(repoDir, files) {
  if (!files.length) return '';
  let diff = '';
  try {
    diff = git(repoDir, ['diff', '--cached', '--unified=2', '--no-color', '--', ...files.map((f) => f.file)]);
  } catch {
    return '';
  }
  if (diff.length > AI_DIFF_MAX_CHARS) {
    diff = `${diff.slice(0, AI_DIFF_MAX_CHARS)}\n\n[diff recortado]`;
  }
  return diff;
}

function aiSummary(repoDir, scopeName, files) {
  if (process.env.DEPLOY_AI_COMMIT === '0' || !files.length) return [];
  const diff = stagedDiff(repoDir, files);
  if (!diff.trim()) return [];

  const prompt = [
    `Redacta las notas del commit de un deploy del ${scopeName} del ERP Synergy.`,
    'Abajo está el diff de lo que entra en este commit.',
    'Escribe de 3 a 8 viñetas en español. Cada línea empieza con "- ".',
    'Describe qué cambió y para qué sirve, en lenguaje claro para el equipo.',
    'Agrupa los cambios relacionados. No menciones nombres de archivos, clases ni código.',
    'Responde solo con las viñetas, sin título ni texto antes o después.',
    '',
    diff,
  ].join('\n');

  try {
    console.log(`> claude -p (resumen del commit, ${scopeName})`);
    // Se corre fuera del repo para que no cargue CLAUDE.md, reglas ni permisos del proyecto.
    const output = execSync('claude -p', {
      cwd: os.tmpdir(),
      input: prompt,
      encoding: 'utf8',
      shell: true,
      windowsHide: true,
      timeout: AI_TIMEOUT_MS,
      maxBuffer: 8 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return parseBullets(output);
  } catch (error) {
    const reason = error.code === 'ETIMEDOUT' ? 'tardó demasiado' : 'no está disponible o falló';
    console.warn(`Resumen con Claude omitido (${reason}). El commit sale sin esa sección.`);
    return [];
  }
}

function parseBullets(text) {
  const bullets = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const match = raw.trim().match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (!match) continue;
    const line = match[1].replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
    if (!line) continue;
    bullets.push(line.length > 160 ? `${line.slice(0, 157)}…` : line);
    if (bullets.length >= 10) break;
  }
  return bullets;
}

function noteLines(notes) {
  const lines = [];
  const labels = [];
  const seen = new Set();
  for (const entry of notes || []) {
    const message = String(entry?.message ?? '').replace(/\s+/g, ' ').trim();
    if (!message || seen.has(message.toLowerCase())) continue;
    seen.add(message.toLowerCase());
    const code = entry?.module || inferModule(message);
    const label = code === 'platform' && !entry?.module ? null : moduleLabel(code);
    if (label) {
      labels.push(label);
      lines.push(`- ${label}: ${stripLeadingModuleLabel(message, code)}`);
    } else {
      lines.push(`- ${message}`);
    }
    if (lines.length >= 40) break;
  }
  return { lines, labels };
}

function areaLines(files) {
  const areas = [];
  for (const { file } of files) {
    const message = areaMessage(file);
    if (message && !areas.includes(message)) areas.push(message);
  }
  return areas;
}

function buildSubject(title, topics) {
  const base = `🚀 ${String(title || 'Deploy').replace(/\s+/g, ' ').trim()}`;
  const unique = [...new Set(topics.filter(Boolean))];
  let subject = base;
  for (let i = 0; i < unique.length; i += 1) {
    const candidate = `${base} · ${unique.slice(0, i + 1).join(', ')}`;
    if (candidate.length > SUBJECT_MAX) break;
    subject = candidate;
  }
  return subject;
}

/**
 * @param {string} repoDir  repo donde se hace el commit (ya con `git add` hecho)
 * @param {object} options
 * @param {string} options.title     p. ej. "Deploying version 0.0.243"
 * @param {Array}  [options.notes]   entradas del changelog de solicitudes
 * @param {string} [options.scope]   "frontend" | "backend"
 * @param {string} [options.buildId]
 */
function buildDeployCommitMessage(repoDir, options) {
  const scopeName = options?.scope === 'backend' ? 'backend' : 'frontend';
  const files = stagedFiles(repoDir);
  const notes = noteLines(options?.notes);
  const areas = areaLines(files);
  const summary = aiSummary(repoDir, scopeName, files);

  const areaTopics = areas.map((area) => area.replace(/^Cambios en /, '')).map(
    (topic) => topic.charAt(0).toUpperCase() + topic.slice(1),
  );
  const subject = buildSubject(options?.title, notes.labels.length ? notes.labels : areaTopics);

  const sections = [];
  if (summary.length) {
    sections.push(['✨ Qué cambió', ...summary.map((line) => `- ${line}`)].join('\n'));
  }
  if (notes.lines.length) {
    sections.push(['📝 Solicitudes', ...notes.lines].join('\n'));
  }
  if (areas.length) {
    sections.push(['🧭 Áreas tocadas', ...areaTopics.map((topic) => `- ${topic}`)].join('\n'));
  }
  if (files.length) {
    const added = files.reduce((sum, f) => sum + f.added, 0);
    const removed = files.reduce((sum, f) => sum + f.removed, 0);
    const label = files.length === 1 ? 'archivo' : 'archivos';
    sections.push(`📊 ${files.length} ${label} · +${added} / −${removed} (${scopeName})`);
  }

  const trailer = options?.buildId ? `\nBuild: ${options.buildId}` : '';
  if (!sections.length) return `${subject}\n${trailer}`.trimEnd() + '\n';
  return `${subject}\n\n${sections.join('\n\n')}\n${trailer}`.trimEnd() + '\n';
}

module.exports = { buildDeployCommitMessage, parseBullets };
