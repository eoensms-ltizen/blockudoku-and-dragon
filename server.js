const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = __dirname;
const dbDir = path.join(root, "db");
const shapesFile = path.join(dbDir, "shapes.json");
const settingsFile = path.join(dbDir, "settings.json");
const charactersFile = path.join(dbDir, "characters.json");
const layoutFile = path.join(dbDir, "layout.json");
const characterAssetsDir = path.join(root, "assets", "characters");
const assetsDir = path.join(root, "assets");
const port = Number(process.env.PORT || 5173);
const host = process.env.HOST || "0.0.0.0";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) request.destroy();
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

function ensureDb() {
  if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
  if (!fs.existsSync(shapesFile)) fs.writeFileSync(shapesFile, "[]", "utf8");
  if (!fs.existsSync(charactersFile)) fs.writeFileSync(charactersFile, "[]", "utf8");
  if (!fs.existsSync(layoutFile)) fs.writeFileSync(layoutFile, `${JSON.stringify(getDefaultLayout(), null, 2)}\n`, "utf8");
  if (!fs.existsSync(settingsFile)) {
    fs.writeFileSync(settingsFile, `${JSON.stringify(getDefaultSettings(), null, 2)}\n`, "utf8");
  }
}

function getDefaultLayout() {
  const item = { x: 0, y: 0, scale: 1, origin: "center" };
  return {
    monster: { ...item },
    player: { ...item },
    board: { ...item },
    tray: { ...item },
  };
}

function loadLayout() {
  ensureDb();
  return { ...getDefaultLayout(), ...JSON.parse(fs.readFileSync(layoutFile, "utf8")) };
}

function normalizeLayoutItem(input = {}, fallback = {}) {
  const origins = new Set(["center", "top-left", "top-right", "bottom-left", "bottom-right"]);
  return {
    x: Math.min(Math.max(Math.round(Number(input.x ?? fallback.x ?? 0)), -2000), 2000),
    y: Math.min(Math.max(Math.round(Number(input.y ?? fallback.y ?? 0)), -2000), 2000),
    scale: Math.min(Math.max(Number(input.scale ?? fallback.scale ?? 1), 0.1), 5),
    origin: origins.has(input.origin) ? input.origin : fallback.origin || "center",
  };
}

function normalizeLayout(input = {}) {
  const defaults = getDefaultLayout();
  return {
    monster: normalizeLayoutItem(input.monster, defaults.monster),
    player: normalizeLayoutItem(input.player, defaults.player),
    board: normalizeLayoutItem(input.board, defaults.board),
    tray: normalizeLayoutItem(input.tray, defaults.tray),
  };
}

function saveLayout(layout) {
  ensureDb();
  fs.writeFileSync(layoutFile, `${JSON.stringify(layout, null, 2)}\n`, "utf8");
}

function loadShapes() {
  ensureDb();
  return JSON.parse(fs.readFileSync(shapesFile, "utf8"));
}

function saveShapes(shapes) {
  ensureDb();
  fs.writeFileSync(shapesFile, `${JSON.stringify(shapes, null, 2)}\n`, "utf8");
}

function loadCharacters() {
  ensureDb();
  return JSON.parse(fs.readFileSync(charactersFile, "utf8"));
}

function saveCharacters(characters) {
  ensureDb();
  fs.writeFileSync(charactersFile, `${JSON.stringify(characters, null, 2)}\n`, "utf8");
}

function getPngSize(filePath) {
  const buffer = fs.readFileSync(filePath);
  if (buffer.length < 24 || buffer.toString("ascii", 1, 4) !== "PNG") return {};
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function getJpegSize(filePath) {
  const buffer = fs.readFileSync(filePath);
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return {};
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) return {};
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  return {};
}

function getImageSize(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return getPngSize(filePath);
  if (ext === ".jpg" || ext === ".jpeg") return getJpegSize(filePath);
  return {};
}

function listImageAssets(dir = assetsDir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return listImageAssets(fullPath);
    const ext = path.extname(entry.name).toLowerCase();
    if (![".png", ".jpg", ".jpeg", ".webp"].includes(ext)) return [];
    const relative = path.relative(root, fullPath).replace(/\\/g, "/");
    const size = getImageSize(fullPath);
    return [{
      url: relative,
      name: entry.name,
      folder: path.dirname(relative).replace(/\\/g, "/"),
      ...size,
    }];
  });
}

function getDefaultSettings() {
  return {
    generatorCandidates: 24,
    pathPlacementLimit: 6,
    pathNodeBudget: 140,
    easyPenalty: 180,
    rescueBonus: 260,
    largePieceSafeBonus: 32,
    largePieceDangerPenalty: 60,
    pokeDamage: 24,
    blockDamage: 18,
    comboDamage: 32,
    comboBonus: 4,
    scorePerBlock: 12,
    scorePerCombo: 100,
    noComboScore: 5,
    monsterKillScore: 500,
    enemyDamage: 135,
    floorHpGrowth: 160
  };
}

function loadSettings() {
  ensureDb();
  return { ...getDefaultSettings(), ...JSON.parse(fs.readFileSync(settingsFile, "utf8")) };
}

function saveSettings(settings) {
  ensureDb();
  fs.writeFileSync(settingsFile, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
}

function normalizeSettings(input) {
  const defaults = getDefaultSettings();
  const next = {};
  Object.entries(defaults).forEach(([key, defaultValue]) => {
    const value = Number(input[key]);
    next[key] = Number.isFinite(value) ? Math.max(0, Math.round(value)) : defaultValue;
  });
  next.generatorCandidates = Math.min(Math.max(next.generatorCandidates, 4), 120);
  next.pathPlacementLimit = Math.min(Math.max(next.pathPlacementLimit, 2), 24);
  next.pathNodeBudget = Math.min(Math.max(next.pathNodeBudget, 20), 1200);
  return next;
}

function sendJson(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data));
}

function normalizeShape(cells) {
  if (!Array.isArray(cells) || cells.length === 0) return null;
  const clean = cells
    .filter((cell) => Array.isArray(cell) && cell.length === 2)
    .map(([row, col]) => [Number(row), Number(col)])
    .filter(([row, col]) => Number.isInteger(row) && Number.isInteger(col) && row >= 0 && row < 5 && col >= 0 && col < 5);

  if (clean.length === 0) return null;
  const seen = new Set();
  const unique = [];
  clean.forEach(([row, col]) => {
    const key = `${row},${col}`;
    if (seen.has(key)) return;
    seen.add(key);
    unique.push([row, col]);
  });

  const minRow = Math.min(...unique.map(([row]) => row));
  const minCol = Math.min(...unique.map(([, col]) => col));
  return unique.map(([row, col]) => [row - minRow, col - minCol]).sort(([aRow, aCol], [bRow, bCol]) => aRow - bRow || aCol - bCol);
}

function normalizeAnimation(animation) {
  const name = String(animation.name || "").trim().toLowerCase();
  const allowedNames = new Set(["idle", "damage", "attack"]);
  if (!allowedNames.has(name)) return null;
  const mode = ["pingpong", "once"].includes(animation.mode) ? animation.mode : "pingpong";
  const normalized = {
    name,
    imageUrl: String(animation.imageUrl || "").slice(0, 256),
    columns: Math.min(Math.max(Math.round(Number(animation.columns) || 1), 1), 128),
    rows: Math.min(Math.max(Math.round(Number(animation.rows) || 1), 1), 128),
    frames: Math.min(Math.max(Math.round(Number(animation.frames) || 1), 1), 999),
    startFrame: Math.min(Math.max(Math.round(Number(animation.startFrame) || 0), 0), 9999),
    frameMs: Math.min(Math.max(Math.round(Number(animation.frameMs) || 100), 24), 2000),
    mode,
    frameWidth: Math.min(Math.max(Math.round(Number(animation.frameWidth) || 256), 16), 2048),
    frameHeight: Math.min(Math.max(Math.round(Number(animation.frameHeight) || 197), 16), 2048),
    scale: Math.min(Math.max(Number(animation.scale) || 1, 0.1), 5),
    offsetX: Math.min(Math.max(Math.round(Number(animation.offsetX) || 0), -1000), 1000),
    offsetY: Math.min(Math.max(Math.round(Number(animation.offsetY) || 0), -1000), 1000),
  };
  return normalized;
}

function normalizeCharacter(body, previous = {}) {
  const animations = Array.isArray(body.animations)
    ? body.animations.map(normalizeAnimation).filter(Boolean)
    : previous.animations || [];

  return {
    ...previous,
    name: String(body.name || previous.name || "Test Character").slice(0, 64),
    role: body.role !== undefined ? (body.role === "player" ? "player" : "monster") : previous.role || "monster",
    imageUrl: String(body.imageUrl || previous.imageUrl || "").slice(0, 256),
    hp: Math.min(Math.max(Math.round(Number(body.hp) || previous.hp || 1200), 1), 999999),
    turns: Math.min(Math.max(Math.round(Number(body.turns) || previous.turns || 3), 1), 99),
    themeA: String(body.themeA || previous.themeA || "#ff6540").slice(0, 16),
    themeB: String(body.themeB || previous.themeB || "#7fd0ff").slice(0, 16),
    active: body.active !== undefined ? Boolean(body.active) : Boolean(previous.active),
    animations,
  };
}

function getSafeAssetName(sourcePath) {
  const parsed = path.parse(sourcePath);
  const base = parsed.name.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "") || "character";
  const ext = [".png", ".jpg", ".jpeg", ".webp"].includes(parsed.ext.toLowerCase()) ? parsed.ext.toLowerCase() : ".png";
  return `${base}-${Date.now()}${ext}`;
}

async function handleApi(request, response, url) {
  const shapeIdMatch = url.pathname.match(/^\/api\/shapes\/([^/]+)$/);
  const characterIdMatch = url.pathname.match(/^\/api\/characters\/([^/]+)$/);

  if (url.pathname === "/api/settings" && request.method === "GET") {
    sendJson(response, 200, { settings: loadSettings() });
    return true;
  }

  if (url.pathname === "/api/settings" && request.method === "PUT") {
    try {
      const body = await readJson(request);
      const settings = normalizeSettings(body.settings || body);
      saveSettings(settings);
      sendJson(response, 200, { settings });
    } catch (error) {
      sendJson(response, 400, { error: "Invalid JSON." });
    }
    return true;
  }

  if (url.pathname === "/api/layout" && request.method === "GET") {
    sendJson(response, 200, { layout: loadLayout() });
    return true;
  }

  if (url.pathname === "/api/layout" && request.method === "PUT") {
    try {
      const body = await readJson(request);
      const layout = normalizeLayout(body.layout || body);
      saveLayout(layout);
      sendJson(response, 200, { layout });
    } catch (error) {
      sendJson(response, 400, { error: "Invalid JSON." });
    }
    return true;
  }

  if (url.pathname === "/api/shapes" && request.method === "GET") {
    sendJson(response, 200, { shapes: loadShapes() });
    return true;
  }

  if (url.pathname === "/api/assets" && request.method === "GET") {
    sendJson(response, 200, { assets: listImageAssets() });
    return true;
  }

  if (url.pathname === "/api/shapes" && request.method === "POST") {
    try {
      const body = await readJson(request);
      const cells = normalizeShape(body.cells);
      if (!cells) {
        sendJson(response, 400, { error: "Shape needs at least one valid cell." });
        return true;
      }

      const shapes = loadShapes();
      const shape = {
        id: `shape-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: String(body.name || `Shape ${shapes.length + 1}`).slice(0, 48),
        enabled: body.enabled !== false,
        cells,
      };
      shapes.push(shape);
      saveShapes(shapes);
      sendJson(response, 201, { shape });
    } catch (error) {
      sendJson(response, 400, { error: "Invalid JSON." });
    }
    return true;
  }

  if (shapeIdMatch && request.method === "PUT") {
    try {
      const body = await readJson(request);
      const shapes = loadShapes();
      const index = shapes.findIndex((shape) => shape.id === shapeIdMatch[1]);
      if (index === -1) {
        sendJson(response, 404, { error: "Shape not found." });
        return true;
      }

      if (body.name !== undefined) shapes[index].name = String(body.name).slice(0, 48);
      if (body.enabled !== undefined) shapes[index].enabled = Boolean(body.enabled);
      if (body.cells !== undefined) {
        const cells = normalizeShape(body.cells);
        if (!cells) {
          sendJson(response, 400, { error: "Shape needs at least one valid cell." });
          return true;
        }
        shapes[index].cells = cells;
      }
      saveShapes(shapes);
      sendJson(response, 200, { shape: shapes[index] });
    } catch (error) {
      sendJson(response, 400, { error: "Invalid JSON." });
    }
    return true;
  }

  if (shapeIdMatch && request.method === "DELETE") {
    const shapes = loadShapes();
    const nextShapes = shapes.filter((shape) => shape.id !== shapeIdMatch[1]);
    saveShapes(nextShapes);
    sendJson(response, 200, { ok: true });
    return true;
  }

  if (url.pathname === "/api/assets/copy" && request.method === "POST") {
    try {
      const body = await readJson(request);
      const sourcePath = String(body.sourcePath || "");
      const ext = path.extname(sourcePath).toLowerCase();
      if (!sourcePath || ![".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
        sendJson(response, 400, { error: "PNG/JPG/WebP image path is required." });
        return true;
      }
      if (!fs.existsSync(sourcePath)) {
        sendJson(response, 404, { error: "Source image was not found." });
        return true;
      }
      if (!fs.existsSync(characterAssetsDir)) fs.mkdirSync(characterAssetsDir, { recursive: true });
      const targetName = getSafeAssetName(sourcePath);
      const targetPath = path.join(characterAssetsDir, targetName);
      fs.copyFileSync(sourcePath, targetPath);
      const imageUrl = `assets/characters/${targetName}`;
      sendJson(response, 201, {
        imageUrl,
        asset: {
          url: imageUrl,
          name: targetName,
          folder: "assets/characters",
          ...getImageSize(targetPath),
          ...inferGridFromName(sourcePath),
        },
      });
    } catch (error) {
      sendJson(response, 400, { error: "Could not copy asset." });
    }
    return true;
  }

  if (url.pathname === "/api/characters" && request.method === "GET") {
    sendJson(response, 200, { characters: loadCharacters() });
    return true;
  }

  if (url.pathname === "/api/characters" && request.method === "POST") {
    try {
      const body = await readJson(request);
      const characters = loadCharacters();
      const character = {
        id: `character-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...normalizeCharacter(body),
      };
      characters.push(character);
      saveCharacters(characters);
      sendJson(response, 201, { character });
    } catch (error) {
      sendJson(response, 400, { error: "Invalid JSON." });
    }
    return true;
  }

  if (characterIdMatch && request.method === "PUT") {
    try {
      const body = await readJson(request);
      const characters = loadCharacters();
      const index = characters.findIndex((character) => character.id === characterIdMatch[1]);
      if (index === -1) {
        sendJson(response, 404, { error: "Character not found." });
        return true;
      }
      characters[index] = {
        id: characters[index].id,
        ...normalizeCharacter(body, characters[index]),
      };
      saveCharacters(characters);
      sendJson(response, 200, { character: characters[index] });
    } catch (error) {
      sendJson(response, 400, { error: "Invalid JSON." });
    }
    return true;
  }

  if (characterIdMatch && request.method === "DELETE") {
    const characters = loadCharacters();
    saveCharacters(characters.filter((character) => character.id !== characterIdMatch[1]));
    sendJson(response, 200, { ok: true });
    return true;
  }

  return false;
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${host}:${port}`);
  handleApi(request, response, url).then((handled) => {
    if (handled) return;

  const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.normalize(path.join(root, pathname));

  if (!filePath.startsWith(root)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    response.writeHead(200, {
      "Content-Type": types[path.extname(filePath)] || "application/octet-stream",
    });
    response.end(data);
  });
  });
});

server.listen(port, host, () => {
  console.log(`Blockudoku Dragon running at http://${host}:${port}`);
});
