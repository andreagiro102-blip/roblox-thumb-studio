import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const IS_WIN = process.platform === 'win32';
const HOME = os.homedir();

export const PROVIDER_META = {
  antigravity: {
    id: 'antigravity',
    name: 'Antigravity',
    command: 'agy',
    badge: 'Google Account',
    description: 'Antigravity CLI (agy) — usa il tuo account Google Antigravity',
    installUrl: 'https://antigravity.google/docs/install',
    installHint: 'Installa Antigravity CLI (`agy`) ed esegui `agy login`',
    models: [
      { id: '', label: 'Default (Account)' },
      { id: 'pro', label: 'Pro (Qualità Alta)' },
      { id: 'flash', label: 'Flash (Veloce)' },
    ],
  },
  claude: {
    id: 'claude',
    name: 'Claude Code',
    command: 'claude',
    badge: 'Claude Pro/Max',
    description: 'Claude Code CLI (`claude -p`) — usa il tuo abbonamento Claude',
    installUrl: 'https://docs.anthropic.com/en/docs/claude-code/overview',
    installHint: 'Installa Claude Code ed esegui `claude login`',
    models: [
      { id: '', label: 'Default (Account)' },
      { id: 'sonnet', label: 'Claude Sonnet' },
      { id: 'opus', label: 'Claude Opus' },
      { id: 'haiku', label: 'Claude Haiku (Veloce)' },
    ],
  },
  codex: {
    id: 'codex',
    name: 'Codex',
    command: 'codex',
    badge: 'ChatGPT / Codex',
    description: 'OpenAI Codex CLI (`codex exec`) — usa il tuo abbonamento ChatGPT/Codex',
    installUrl: 'https://github.com/openai/codex',
    installHint: 'Installa `npm i -g @openai/codex` ed esegui `codex login`',
    models: [
      { id: '', label: 'Default (Account)' },
      { id: 'gpt-5.4', label: 'GPT-5.4' },
      { id: 'gpt-5.3-codex', label: 'GPT-5.3 Codex' },
      { id: 'o4-mini', label: 'o4-mini (Veloce)' },
    ],
  },
};

function candidatePaths(cmd) {
  const candidates = [];
  if (IS_WIN) {
    const appData = process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming');
    const localAppData = process.env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local');
    const dirs = [
      path.join(HOME, '.local', 'bin'),
      path.join(appData, 'npm'),
      path.join(appData, 'Antigravity', 'bin'),
      path.join(localAppData, 'Antigravity', 'bin'),
      path.join(localAppData, 'Programs', 'Antigravity', 'bin'),
      path.join(HOME, '.antigravity', 'bin'),
      'C:\\nvm4w\\nodejs',
    ];
    for (const d of dirs) {
      for (const ext of ['.exe', '.cmd', '.bat']) {
        candidates.push(path.join(d, `${cmd}${ext}`));
      }
    }
  } else {
    const dirs = [
      path.join(HOME, '.local', 'bin'),
      path.join(HOME, '.antigravity', 'bin'),
      '/usr/local/bin',
      '/opt/homebrew/bin',
      path.join(HOME, '.npm-global', 'bin'),
    ];
    for (const d of dirs) {
      candidates.push(path.join(d, cmd));
    }
  }
  return candidates;
}

function locateBinary(cmd) {
  return new Promise((resolve) => {
    const finder = IS_WIN ? 'where.exe' : 'which';
    execFile(finder, [cmd], { timeout: 3000, windowsHide: true }, (err, stdout) => {
      if (!err && stdout) {
        const lines = stdout
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        // On Windows prefer .exe or .cmd over extensionless bash shims or .ps1
        const preferred = IS_WIN
          ? lines.find((l) => /\.(exe|cmd|bat)$/i.test(l)) || lines[0]
          : lines[0];
        if (preferred && fs.existsSync(preferred)) {
          resolve(preferred);
          return;
        }
      }
      for (const p of candidatePaths(cmd)) {
        if (fs.existsSync(p)) {
          resolve(p);
          return;
        }
      }
      resolve(null);
    });
  });
}

function spawnCli(binPath, args, options = {}) {
  const isBatch = IS_WIN && /\.(cmd|bat)$/i.test(binPath);
  if (isBatch) {
    const comspec = process.env.ComSpec || 'cmd.exe';
    return spawn(comspec, ['/d', '/s', '/c', binPath, ...args], {
      ...options,
      shell: false,
      windowsHide: true,
    });
  }
  return spawn(binPath, args, {
    ...options,
    shell: false,
    windowsHide: true,
  });
}

function runQuickCommand(binPath, args, timeoutMs = 4500) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let settled = false;
    const child = spawnCli(binPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          child.kill();
        } catch {}
        resolve({ ok: false, code: -1, stdout, stderr: 'timeout' });
      }
    }, timeoutMs);

    child.stdout?.on('data', (d) => (stdout += d.toString()));
    child.stderr?.on('data', (d) => (stderr += d.toString()));
    child.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ ok: false, code: -1, stdout, stderr: err.message });
      }
    });
    child.on('close', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ ok: code === 0, code, stdout: stdout.trim(), stderr: stderr.trim() });
      }
    });
  });
}

export async function detectProviders() {
  const results = {};

  await Promise.all(
    Object.values(PROVIDER_META).map(async (meta) => {
      const binPath = await locateBinary(meta.command);
      if (!binPath) {
        results[meta.id] = {
          ...meta,
          installed: false,
          authenticated: false,
          status: 'not_installed',
          version: null,
          binaryPath: null,
        };
        return;
      }

      const verRes = await runQuickCommand(binPath, ['--version'], 4000);
      const version = (verRes.stdout || verRes.stderr || '').split(/\r?\n/)[0]?.trim() || 'installed';

      let authenticated = true;
      let authDetail = 'Account CLI pronto';

      if (meta.id === 'antigravity') {
        const authRes = await runQuickCommand(binPath, ['login', '--status'], 4000);
        authenticated = authRes.ok;
        authDetail = authRes.ok
          ? authRes.stdout || 'Autenticato'
          : 'Esegui `agy login` per collegare il tuo account';
      } else if (meta.id === 'claude') {
        const authRes = await runQuickCommand(binPath, ['auth', 'status'], 4000);
        if (authRes.ok || /loggedIn["']?\s*:\s*true|authenticated|claude\.ai/i.test(authRes.stdout)) {
          authenticated = true;
          authDetail = 'Account Claude collegato';
        } else if (/not logged in|loggedIn["']?\s*:\s*false/i.test(authRes.stdout + authRes.stderr)) {
          authenticated = false;
          authDetail = 'Esegui `claude login` per collegare il tuo account';
        }
      } else if (meta.id === 'codex') {
        const codexAuthFile = path.join(
          process.env.CODEX_HOME || path.join(HOME, '.codex'),
          'auth.json'
        );
        if (fs.existsSync(codexAuthFile)) {
          authenticated = true;
          authDetail = 'Account Codex/ChatGPT collegato';
        } else {
          authDetail = 'CLI trovata (esegui `codex login` se non autenticato)';
        }
      }

      results[meta.id] = {
        ...meta,
        installed: true,
        authenticated,
        status: authenticated ? 'ready' : 'login_required',
        version,
        authDetail,
        binaryPath: binPath,
      };
    })
  );

  return results;
}

function buildAccountEnv(useAccountUsage = true) {
  const env = { ...process.env };
  if (useAccountUsage) {
    // Strip pay-as-you-go API keys so CLIs use the user's logged-in account subscription
    delete env.ANTHROPIC_API_KEY;
    delete env.OPENAI_API_KEY;
    delete env.GEMINI_API_KEY;
    delete env.GOOGLE_API_KEY;
  }
  // Ensure clean UTF-8 output on Windows
  env.PYTHONIOENCODING = 'utf-8';
  env.NO_COLOR = '1';
  return env;
}

/**
 * Streams a chat completion from the selected local AI CLI using the user's account subscription.
 * Calls callbacks:
 *  - onDelta(text)
 *  - onStatus(statusText)
 *  - onSession(sessionId)
 *  - onDone({ fullText, sessionId, usage })
 *  - onError(errMessage)
 */
export async function runProviderStream({
  providerId,
  prompt,
  model,
  sessionId,
  cwd,
  previewImagePath,
  useAccountUsage = true,
  onDelta,
  onStatus,
  onSession,
  onDone,
  onError,
}) {
  const meta = PROVIDER_META[providerId];
  if (!meta) {
    onError(`Unknown provider: ${providerId}`);
    return null;
  }

  const binPath = await locateBinary(meta.command);
  if (!binPath) {
    onError(
      `${meta.name} CLI (\`${meta.command}\`) non trovata su questo computer. ${meta.installHint}`
    );
    return null;
  }

  let args = [];
  if (providerId === 'claude') {
    args = [
      '-p',
      '--output-format',
      'stream-json',
      '--verbose',
      '--include-partial-messages',
      '--permission-mode',
      'dontAsk',
    ];
    if (model) args.push('--model', model);
    if (sessionId) args.push('--resume', sessionId);
  } else if (providerId === 'codex') {
    if (sessionId) {
      args = ['exec', 'resume', sessionId, '-', '--json', '--skip-git-repo-check'];
      if (model) args.push('-m', model);
    } else {
      args = ['exec', '-', '--json', '--skip-git-repo-check', '--sandbox', 'read-only'];
      if (model) args.push('-m', model);
      if (previewImagePath && fs.existsSync(previewImagePath)) {
        args.push('-i', previewImagePath);
      }
    }
  } else if (providerId === 'antigravity') {
    args = ['-p', '--output-format', 'stream-json'];
    if (model) args.push('--model', model);
    if (sessionId) args.push('--conversation', sessionId);
  }

  onStatus?.(`Avvio ${meta.name} (${useAccountUsage ? 'Account Usage' : 'Env Config'})...`);

  const child = spawnCli(binPath, args, {
    cwd: cwd || process.cwd(),
    env: buildAccountEnv(useAccountUsage),
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  let stdoutBuffer = '';
  let stderrBuffer = '';
  let fullText = '';
  let receivedStreamDeltas = false;
  let activeSessionId = sessionId || null;
  let usageInfo = null;
  let finished = false;

  const emitText = (chunk) => {
    if (!chunk) return;
    fullText += chunk;
    onDelta?.(chunk);
  };

  const handleJsonLine = (line) => {
    let evt;
    try {
      evt = JSON.parse(line);
    } catch {
      // Plain text fallback if CLI didn't emit JSON
      if (line.trim()) {
        emitText(line + '\n');
      }
      return;
    }

    // Session / Thread / Conversation ID detection
    const foundSession =
      evt.session_id ||
      evt.thread_id ||
      evt.conversation_id ||
      evt.conversationId ||
      evt.sessionId;
    if (foundSession && foundSession !== activeSessionId) {
      activeSessionId = foundSession;
      onSession?.(activeSessionId);
    }

    // ---- CLAUDE CODE stream-json ----
    if (providerId === 'claude') {
      if (evt.type === 'stream_event') {
        const inner = evt.event;
        if (inner?.type === 'content_block_delta' && inner.delta?.type === 'text_delta') {
          receivedStreamDeltas = true;
          emitText(inner.delta.text);
        }
      } else if (evt.type === 'assistant' && !receivedStreamDeltas) {
        const blocks = evt.message?.content || [];
        for (const b of blocks) {
          if (b.type === 'text' && b.text) {
            emitText(b.text);
          }
        }
      } else if (evt.type === 'result') {
        if (evt.is_error) {
          stderrBuffer += '\n' + (evt.result || 'Claude Code returned an error');
        } else if (!fullText && typeof evt.result === 'string') {
          emitText(evt.result);
        }
        if (evt.usage) usageInfo = evt.usage;
      }
      return;
    }

    // ---- OPENAI CODEX exec --json ----
    if (providerId === 'codex') {
      if (evt.type === 'thread.started' && evt.thread_id) {
        activeSessionId = evt.thread_id;
        onSession?.(activeSessionId);
        onStatus?.('Codex connesso, generazione codice thumbnail...');
      } else if (evt.type === 'item.completed' || evt.type === 'item.updated') {
        const item = evt.item;
        if (item?.type === 'reasoning' && item.text) {
          onStatus?.('Codex sta progettando la composizione...');
        } else if (item?.type === 'agent_message' && typeof item.text === 'string') {
          if (item.text.startsWith(fullText)) {
            const delta = item.text.slice(fullText.length);
            if (delta) emitText(delta);
          } else if (evt.type === 'item.completed') {
            emitText(item.text);
          }
        }
      } else if (evt.type === 'turn.completed' && evt.usage) {
        usageInfo = evt.usage;
      } else if (evt.type === 'error' || evt.type === 'turn.failed') {
        stderrBuffer += '\n' + (evt.message || evt.error?.message || JSON.stringify(evt));
      }
      return;
    }

    // ---- ANTIGRAVITY agy --output-format stream-json ----
    if (providerId === 'antigravity') {
      if (typeof evt.delta === 'string') {
        receivedStreamDeltas = true;
        emitText(evt.delta);
      } else if (evt.delta?.text) {
        receivedStreamDeltas = true;
        emitText(evt.delta.text);
      } else if (evt.type === 'content_block_delta' && evt.delta?.text) {
        receivedStreamDeltas = true;
        emitText(evt.delta.text);
      } else if (typeof evt.text === 'string') {
        emitText(evt.text);
      } else if (typeof evt.content === 'string') {
        emitText(evt.content);
      } else if (typeof evt.result === 'string' && !fullText) {
        emitText(evt.result);
      } else if (evt.message?.content) {
        if (typeof evt.message.content === 'string') {
          emitText(evt.message.content);
        } else if (Array.isArray(evt.message.content)) {
          for (const part of evt.message.content) {
            if (part?.text) emitText(part.text);
          }
        }
      }
      if (evt.usage) usageInfo = evt.usage;
    }
  };

  child.stdout.on('data', (chunk) => {
    stdoutBuffer += chunk.toString('utf8');
    let newlineIdx;
    while ((newlineIdx = stdoutBuffer.indexOf('\n')) !== -1) {
      const line = stdoutBuffer.slice(0, newlineIdx).replace(/\r$/, '');
      stdoutBuffer = stdoutBuffer.slice(newlineIdx + 1);
      if (line.trim()) {
        handleJsonLine(line);
      }
    }
  });

  child.stderr.on('data', (chunk) => {
    stderrBuffer += chunk.toString('utf8');
  });

  child.on('error', (err) => {
    if (!finished) {
      finished = true;
      onError?.(`Errore avvio ${meta.name}: ${err.message}`);
    }
  });

  child.on('close', (code) => {
    if (stdoutBuffer.trim()) {
      handleJsonLine(stdoutBuffer.trim());
      stdoutBuffer = '';
    }
    if (!finished) {
      finished = true;
      if (code !== 0 && !fullText.trim()) {
        const cleanErr = stderrBuffer.trim() || `Processo terminato con codice ${code}`;
        onError?.(`${meta.name} ha restituito un errore: ${cleanErr}`);
      } else {
        onDone?.({
          fullText,
          sessionId: activeSessionId,
          usage: usageInfo,
        });
      }
    }
  });

  // Pipe prompt via stdin cleanly (no shell-escaping bugs on Windows!)
  try {
    child.stdin.write(prompt, 'utf8');
    child.stdin.end();
  } catch (err) {
    if (!finished) {
      finished = true;
      onError?.(`Errore invio prompt a ${meta.name}: ${err.message}`);
    }
  }

  return child;
}

export function extractHtmlCode(markdownText) {
  if (!markdownText) return null;
  // Prefer ```html fenced block, fallback to generic ``` block containing HTML tags
  const htmlMatches = [...markdownText.matchAll(/```(?:html|htm)\s*\r?\n([\s\S]*?)```/gi)];
  if (htmlMatches.length > 0) {
    return htmlMatches[htmlMatches.length - 1][1].trim();
  }
  const genericMatches = [...markdownText.matchAll(/```\s*\r?\n([\s\S]*?)```/g)];
  for (let i = genericMatches.length - 1; i >= 0; i--) {
    const candidate = genericMatches[i][1].trim();
    if (/<(style|div|svg|canvas|section|h1|img)/i.test(candidate)) {
      return candidate;
    }
  }
  return null;
}
