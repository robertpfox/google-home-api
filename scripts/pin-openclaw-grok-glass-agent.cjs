/**
 * Creates a pinned Glass sidebar agent "OpenClaw + Grok" and registers it in Cursor state.
 * Close Cursor or reload window after running.
 */
const Database = require('better-sqlite3');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PROJECT_ID = 'b7e2f1a0-8c4d-4e9f-a1b2-openclawgrok01';
const COMPOSER_ID = 'c8f3a2b1-9d5e-4f0a-b2c3-openclawgrok01';
const AGENT_NAME = 'OpenClaw + Grok';
const WORKSPACE = {
  id: '16dcea726c62ea6d91da1a11fc0bf312',
  uri: {
    $mid: 1,
    fsPath: 'c:\\cursor\\cursor-agents\\openclaw-agent',
    _sep: 1,
    external: 'file:///c%3A/cursor/cursor-agents/openclaw-agent',
    path: '/c:/cursor/cursor-agents/openclaw-agent',
    scheme: 'file',
  },
};

const now = Date.now();
const globalDbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const wsBase = path.join(process.env.APPDATA, 'Cursor/User/workspaceStorage');

function readJson(db, key) {
  const row = db.prepare('SELECT value FROM ItemTable WHERE key = ?').get(key);
  if (!row) return null;
  return JSON.parse(row.value.toString('utf8'));
}

function writeJson(db, key, value) {
  const payload = JSON.stringify(value);
  const existing = db.prepare('SELECT key FROM ItemTable WHERE key = ?').get(key);
  if (existing) {
    db.prepare('UPDATE ItemTable SET value = ? WHERE key = ?').run(Buffer.from(payload, 'utf8'), key);
  } else {
    db.prepare('INSERT INTO ItemTable (key, value) VALUES (?, ?)').run(key, Buffer.from(payload, 'utf8'));
  }
}

function upsertGlobal() {
  const db = new Database(globalDbPath);
  try {
    const projects = readJson(db, 'glass.localAgentProjects.v1') || [];
    if (!projects.some((p) => p.id === PROJECT_ID)) {
      projects.unshift({
        id: PROJECT_ID,
        name: AGENT_NAME,
        workspace: WORKSPACE,
        createdAt: now,
        lastUpdatedAt: now,
        isArchived: false,
      });
      writeJson(db, 'glass.localAgentProjects.v1', projects);
      console.log('Added local agent project:', PROJECT_ID);
    } else {
      console.log('Local agent project already exists');
    }

    const membership = readJson(db, 'glass.localAgentProjectMembership.v1') || {};
    membership[COMPOSER_ID] = PROJECT_ID;
    writeJson(db, 'glass.localAgentProjectMembership.v1', membership);
    console.log('Linked composer -> project');

    const headers = readJson(db, 'composer.composerHeaders') || { allComposers: [] };
    const list = headers.allComposers || [];
    if (!list.some((c) => c.composerId === COMPOSER_ID)) {
      list.unshift({
        type: 'head',
        composerId: COMPOSER_ID,
        name: AGENT_NAME,
        lastUpdatedAt: now,
        conversationCheckpointLastUpdatedAt: now,
        createdAt: now,
        unifiedMode: 'agent',
        forceMode: 'edit',
        hasUnreadMessages: false,
        contextUsagePercent: 0,
        totalLinesAdded: 0,
        totalLinesRemoved: 0,
        filesChangedCount: 0,
        subtitle: 'OpenClaw ↔ Grok bridge — use @openclaw-grok for hard tasks',
        hasBlockingPendingActions: false,
        isArchived: false,
        isDraft: false,
        isWorktree: false,
        worktreeStartedReadOnly: false,
        isSpec: false,
        isProject: false,
        isBestOfNSubcomposer: false,
        numSubComposers: 0,
        referencedPlans: [],
        branches: [],
        workspaceIdentifier: WORKSPACE,
      });
      writeJson(db, 'composer.composerHeaders', { ...headers, allComposers: list });
      console.log('Added composer header');
    } else {
      console.log('Composer header already exists');
    }
  } finally {
    db.close();
  }
}

function pinInWorkspace(wsFolder) {
  const dbPath = path.join(wsBase, wsFolder, 'state.vscdb');
  if (!fs.existsSync(dbPath)) return;
  const db = new Database(dbPath);
  try {
    const pinned = readJson(db, 'cursor/pinnedComposers') || [];
    if (!pinned.includes(COMPOSER_ID)) {
      pinned.unshift(COMPOSER_ID);
      writeJson(db, 'cursor/pinnedComposers', pinned);
      console.log('Pinned in workspace:', wsFolder);
    }
  } finally {
    db.close();
  }
}

upsertGlobal();
for (const name of fs.readdirSync(wsBase)) {
  pinInWorkspace(name);
}
console.log('\nDone. Composer ID:', COMPOSER_ID);
console.log('Reload Cursor (Ctrl+Shift+P → Developer: Reload Window) to see "OpenClaw + Grok" under Pinned.');
