const editorState = {
  cells: new Set(),
  shapes: [],
  selectedId: null,
  settings: {},
  characters: [],
  assets: [],
  selectedCharacterId: null,
  previewTimer: null,
  previewFrame: 0,
  previewDirection: 1,
};

const shapeCanvas = document.querySelector("#shapeCanvas");
const shapeList = document.querySelector("#shapeList");
const shapeName = document.querySelector("#shapeName");
const shapeCount = document.querySelector("#shapeCount");
const adminStatus = document.querySelector("#adminStatus");
const saveShapeButton = document.querySelector("#saveShapeButton");
const updateShapeButton = document.querySelector("#updateShapeButton");
const clearShapeButton = document.querySelector("#clearShapeButton");
const balanceForm = document.querySelector("#balanceForm");
const balanceStatus = document.querySelector("#balanceStatus");
const reloadBalanceButton = document.querySelector("#reloadBalanceButton");
const layoutForm = document.querySelector("#layoutForm");
const layoutRows = document.querySelector("#layoutRows");
const layoutStatus = document.querySelector("#layoutStatus");
const reloadLayoutButton = document.querySelector("#reloadLayoutButton");
const resetLayoutButton = document.querySelector("#resetLayoutButton");
const characterForm = document.querySelector("#characterForm");
const characterStatus = document.querySelector("#characterStatus");
const characterList = document.querySelector("#characterList");
const characterTableBody = document.querySelector("#characterTableBody");
const characterCount = document.querySelector("#characterCount");
const animationRows = document.querySelector("#animationRows");
const addAnimationButton = document.querySelector("#addAnimationButton");
const copyAssetButton = document.querySelector("#copyAssetButton");
const sourceImagePath = document.querySelector("#sourceImagePath");
const newCharacterButton = document.querySelector("#newCharacterButton");
const updateCharacterButton = document.querySelector("#updateCharacterButton");
const previewAnimationSelect = document.querySelector("#previewAnimationSelect");
const characterPreviewSprite = document.querySelector("#characterPreviewSprite");
const assetSelect = document.querySelector("#assetSelect");
const assetList = document.querySelector("#assetList");
const refreshAssetsButton = document.querySelector("#refreshAssetsButton");
const useAssetButton = document.querySelector("#useAssetButton");
const spriteLabStatus = document.querySelector("#spriteLabStatus");
const applyIdleButton = document.querySelector("#applyIdleButton");
const applyAttackButton = document.querySelector("#applyAttackButton");
const applyDamageButton = document.querySelector("#applyDamageButton");
const frameStrip = document.querySelector("#frameStrip");
const sheetImageSize = document.querySelector("#sheetImageSize");
const sheetGridSize = document.querySelector("#sheetGridSize");
const sheetFrameSize = document.querySelector("#sheetFrameSize");
const sheetCurrentFrame = document.querySelector("#sheetCurrentFrame");
const labInputs = {
  columns: document.querySelector("#labColumns"),
  rows: document.querySelector("#labRows"),
  frames: document.querySelector("#labFrames"),
  startFrame: document.querySelector("#labStartFrame"),
  frameMs: document.querySelector("#labFrameMs"),
  mode: document.querySelector("#labMode"),
  frameWidth: document.querySelector("#labFrameWidth"),
  frameHeight: document.querySelector("#labFrameHeight"),
  scale: document.querySelector("#labScale"),
  offsetX: document.querySelector("#labOffsetX"),
  offsetY: document.querySelector("#labOffsetY"),
};
const ADMIN_SERVER_URL = "http://127.0.0.1:5173/admin.html";
const isFileMode = window.location.protocol === "file:";

function setStatus(message) {
  adminStatus.textContent = message;
}

function setBalanceStatus(message) {
  balanceStatus.textContent = message;
}

function setLayoutStatus(message) {
  layoutStatus.textContent = message;
}

function setCharacterStatus(message) {
  characterStatus.textContent = message;
}

function setSpriteLabStatus(message) {
  spriteLabStatus.textContent = message;
}

async function requestJson(url, options = {}) {
  if (isFileMode && url.startsWith("/api/")) {
    throw new Error(`DB tools need the local server. Open ${ADMIN_SERVER_URL}`);
  }
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

function renderCanvas() {
  shapeCanvas.innerHTML = "";
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const cell = document.createElement("button");
      const key = `${row},${col}`;
      cell.className = `admin-cell ${editorState.cells.has(key) ? "on" : ""}`;
      cell.type = "button";
      cell.setAttribute("aria-label", `${row + 1}행 ${col + 1}열`);
      cell.addEventListener("click", () => {
        if (editorState.cells.has(key)) editorState.cells.delete(key);
        else editorState.cells.add(key);
        renderCanvas();
      });
      shapeCanvas.append(cell);
    }
  }
}

function normalizeCells(cells) {
  const list = [...cells].map((key) => key.split(",").map(Number));
  if (list.length === 0) return [];
  const minRow = Math.min(...list.map(([row]) => row));
  const minCol = Math.min(...list.map(([, col]) => col));
  return list
    .map(([row, col]) => [row - minRow, col - minCol])
    .sort(([aRow, aCol], [bRow, bCol]) => aRow - bRow || aCol - bCol);
}

function cellsToSet(cells) {
  return new Set(cells.map(([row, col]) => `${row},${col}`));
}

async function loadShapes() {
  const data = await requestJson("/api/shapes");
  editorState.shapes = data.shapes;
  renderShapeList();
}

function renderShapeList() {
  shapeList.innerHTML = "";
  shapeCount.textContent = `${editorState.shapes.length} shapes`;

  editorState.shapes.forEach((shape) => {
    const card = document.createElement("article");
    card.className = `shape-card ${shape.id === editorState.selectedId ? "selected" : ""} ${shape.enabled === false ? "disabled" : ""}`;

    const preview = document.createElement("button");
    preview.className = "shape-preview";
    preview.type = "button";
    preview.addEventListener("click", () => selectShape(shape));
    preview.append(createPreviewGrid(shape.cells));

    const meta = document.createElement("div");
    meta.className = "shape-meta";
    const title = document.createElement("strong");
    title.textContent = shape.name;
    const detail = document.createElement("small");
    detail.textContent = `${shape.cells.length}칸 / ${shape.enabled === false ? "꺼짐" : "켜짐"}`;
    meta.append(title, detail);

    const actions = document.createElement("div");
    actions.className = "shape-actions";
    const toggle = document.createElement("button");
    toggle.className = "admin-button tiny secondary";
    toggle.type = "button";
    toggle.textContent = shape.enabled === false ? "켜기" : "끄기";
    toggle.addEventListener("click", () => toggleShape(shape));
    const remove = document.createElement("button");
    remove.className = "admin-button tiny danger";
    remove.type = "button";
    remove.textContent = "삭제";
    remove.addEventListener("click", () => deleteShape(shape));
    actions.append(toggle, remove);

    card.append(preview, meta, actions);
    shapeList.append(card);
  });
}

function createPreviewGrid(cells) {
  const maxRow = Math.max(...cells.map(([row]) => row));
  const maxCol = Math.max(...cells.map(([, col]) => col));
  const set = cellsToSet(cells);
  const grid = document.createElement("span");
  grid.className = "shape-preview-grid";
  grid.style.gridTemplateColumns = `repeat(${maxCol + 1}, 16px)`;
  grid.style.gridTemplateRows = `repeat(${maxRow + 1}, 16px)`;

  for (let row = 0; row <= maxRow; row += 1) {
    for (let col = 0; col <= maxCol; col += 1) {
      const dot = document.createElement("span");
      dot.className = `shape-preview-cell ${set.has(`${row},${col}`) ? "on" : ""}`;
      grid.append(dot);
    }
  }
  return grid;
}

function selectShape(shape) {
  editorState.selectedId = shape.id;
  editorState.cells = cellsToSet(shape.cells);
  shapeName.value = shape.name;
  updateShapeButton.disabled = false;
  renderCanvas();
  renderShapeList();
  setStatus(`${shape.name} 선택됨`);
}

function clearEditor() {
  editorState.selectedId = null;
  editorState.cells.clear();
  shapeName.value = "새 도형";
  updateShapeButton.disabled = true;
  renderCanvas();
  renderShapeList();
  setStatus("편집기를 비웠습니다.");
}

async function saveShape() {
  const cells = normalizeCells(editorState.cells);
  if (cells.length === 0) {
    setStatus("도형은 최소 1칸 이상 필요합니다.");
    return;
  }
  await requestJson("/api/shapes", {
    method: "POST",
    body: JSON.stringify({ name: shapeName.value, cells, enabled: true }),
  });
  setStatus("새 도형을 저장했습니다.");
  await loadShapes();
}

async function updateShape() {
  if (!editorState.selectedId) return;
  const cells = normalizeCells(editorState.cells);
  if (cells.length === 0) {
    setStatus("도형은 최소 1칸 이상 필요합니다.");
    return;
  }
  await requestJson(`/api/shapes/${editorState.selectedId}`, {
    method: "PUT",
    body: JSON.stringify({ name: shapeName.value, cells }),
  });
  setStatus("도형을 수정했습니다.");
  await loadShapes();
}

async function toggleShape(shape) {
  await requestJson(`/api/shapes/${shape.id}`, {
    method: "PUT",
    body: JSON.stringify({ enabled: shape.enabled === false }),
  });
  await loadShapes();
}

async function deleteShape(shape) {
  await requestJson(`/api/shapes/${shape.id}`, { method: "DELETE" });
  if (editorState.selectedId === shape.id) clearEditor();
  setStatus("도형을 삭제했습니다.");
  await loadShapes();
}

async function loadBalance() {
  const data = await requestJson("/api/settings");
  editorState.settings = data.settings;
  Object.entries(data.settings).forEach(([key, value]) => {
    const input = balanceForm.elements[key];
    if (input) input.value = value;
  });
  setBalanceStatus("밸런스 값을 불러왔습니다.");
}

async function saveBalance(event) {
  event.preventDefault();
  const settings = {};
  Array.from(balanceForm.elements).forEach((element) => {
    if (!element.name) return;
    settings[element.name] = Number(element.value);
  });
  const data = await requestJson("/api/settings", {
    method: "PUT",
    body: JSON.stringify({ settings }),
  });
  editorState.settings = data.settings;
  setBalanceStatus("밸런스를 저장했습니다. 게임을 새로 시작하면 적용됩니다.");
}

const LAYOUT_TARGETS = [
  ["monster", "Monster Panel"],
  ["player", "Player Panel"],
  ["board", "Board Panel"],
  ["tray", "Block Tray"],
];

function getDefaultLayout() {
  return Object.fromEntries(LAYOUT_TARGETS.map(([key]) => [key, { x: 0, y: 0, scale: 1, origin: "center" }]));
}

function renderLayoutRows(layout = getDefaultLayout()) {
  layoutRows.innerHTML = "";
  LAYOUT_TARGETS.forEach(([key, label]) => {
    const item = layout[key] || getDefaultLayout()[key];
    const row = document.createElement("div");
    row.className = "layout-row";
    row.dataset.target = key;
    row.innerHTML = `
      <strong>${label}</strong>
      <label><span>X</span><input name="x" class="admin-input" type="number" value="${item.x || 0}" /></label>
      <label><span>Y</span><input name="y" class="admin-input" type="number" value="${item.y || 0}" /></label>
      <label><span>Scale</span><input name="scale" class="admin-input" type="number" min="0.1" max="5" step="0.05" value="${item.scale || 1}" /></label>
      <label><span>Origin</span><select name="origin" class="admin-input">
        <option value="center">Center</option>
        <option value="top-left">Top Left</option>
        <option value="top-right">Top Right</option>
        <option value="bottom-left">Bottom Left</option>
        <option value="bottom-right">Bottom Right</option>
      </select></label>
    `;
    row.querySelector('[name="origin"]').value = item.origin || "center";
    layoutRows.append(row);
  });
}

async function loadAssets() {
  const data = await requestJson("/api/assets");
  editorState.assets = data.assets;
  renderAssets();
}

function renderAssets() {
  assetSelect.innerHTML = "";
  assetList.innerHTML = "";
  editorState.assets.forEach((asset) => {
    const option = document.createElement("option");
    option.value = asset.url;
    option.textContent = `${asset.url}${asset.width ? ` (${asset.width}x${asset.height})` : ""}`;
    assetSelect.append(option);

    const button = document.createElement("button");
    button.className = "asset-chip";
    button.type = "button";
    button.textContent = asset.name;
    button.title = asset.url;
    button.addEventListener("click", () => {
      assetSelect.value = asset.url;
      useSelectedAsset();
    });
    assetList.append(button);
  });
  setSpriteLabStatus(`${editorState.assets.length}개 프로젝트 이미지를 불러왔습니다.`);
}

function useSelectedAsset() {
  const url = assetSelect.value;
  if (!url) return;
  characterForm.elements.imageUrl.value = url;
  updateSheetMeta();
  restartPreview();
  setSpriteLabStatus(`${url} 테스트 중`);
}

function updateSheetMeta() {
  const url = assetSelect.value || characterForm.elements.imageUrl.value;
  const asset = editorState.assets.find((item) => item.url === url);
  const columns = Math.max(1, Number(labInputs.columns.value) || 1);
  const rows = Math.max(1, Number(labInputs.rows.value) || 1);
  const frames = Math.max(1, Number(labInputs.frames.value) || 1);
  const frameWidth = Number(labInputs.frameWidth.value) || 0;
  const frameHeight = Number(labInputs.frameHeight.value) || 0;
  sheetImageSize.textContent = asset?.width && asset?.height ? `${asset.width} x ${asset.height}` : "-";
  sheetGridSize.textContent = `${columns} x ${rows}`;
  sheetFrameSize.textContent = `${frameWidth || "-"} x ${frameHeight || "-"}`;
  sheetCurrentFrame.textContent = `${editorState.previewFrame + 1} / ${frames}`;
  renderFrameStrip();
}

function renderFrameStrip() {
  if (!frameStrip) return;
  const animation = readLabAnimation("idle");
  const imageUrl = animation.imageUrl;
  const frames = Math.max(1, Math.min(Number(animation.frames) || 1, 120));
  const startFrame = Math.max(0, Number(animation.startFrame) || 0);
  frameStrip.innerHTML = "";
  if (!imageUrl) return;
  for (let frame = 0; frame < frames; frame += 1) {
    const actualFrame = startFrame + frame;
    const thumb = document.createElement("button");
    thumb.className = `frame-thumb ${frame === editorState.previewFrame ? "active" : ""}`;
    thumb.type = "button";
    thumb.title = `Frame ${actualFrame + 1}`;
    thumb.style.backgroundImage = `url("${imageUrl}")`;
    thumb.style.backgroundSize = `${animation.columns * 100}% ${animation.rows * 100}%`;
    const col = actualFrame % animation.columns;
    const row = Math.floor(actualFrame / animation.columns);
    const x = animation.columns === 1 ? 0 : (col / (animation.columns - 1)) * 100;
    const y = animation.rows === 1 ? 0 : (row / (animation.rows - 1)) * 100;
    thumb.style.backgroundPosition = `${x}% ${y}%`;
    thumb.addEventListener("click", () => {
      editorState.previewFrame = frame;
      setPreviewFrame(frame, animation);
    });
    frameStrip.append(thumb);
  }
}

function readLabAnimation(name = "idle") {
  return {
    name,
    imageUrl: characterForm.elements.imageUrl.value,
    columns: Number(labInputs.columns.value),
    rows: Number(labInputs.rows.value),
    frames: Number(labInputs.frames.value),
    startFrame: Number(labInputs.startFrame.value),
    frameMs: Number(labInputs.frameMs.value),
    mode: labInputs.mode.value,
    frameWidth: Number(labInputs.frameWidth.value),
    frameHeight: Number(labInputs.frameHeight.value),
    scale: Number(labInputs.scale.value),
    offsetX: Number(labInputs.offsetX.value),
    offsetY: Number(labInputs.offsetY.value),
  };
}

function writeLabAnimation(animation) {
  if (animation.imageUrl) characterForm.elements.imageUrl.value = animation.imageUrl;
  labInputs.columns.value = animation.columns || 1;
  labInputs.rows.value = animation.rows || 1;
  labInputs.frames.value = animation.frames || 1;
  labInputs.startFrame.value = animation.startFrame || 0;
  labInputs.frameMs.value = animation.frameMs || 70;
  labInputs.mode.value = animation.mode === "once" ? "once" : "pingpong";
  labInputs.frameWidth.value = animation.frameWidth || 256;
  labInputs.frameHeight.value = animation.frameHeight || 197;
  labInputs.scale.value = animation.scale || 1;
  labInputs.offsetX.value = animation.offsetX || 0;
  labInputs.offsetY.value = animation.offsetY || 0;
  restartPreview();
}

function upsertAnimation(animation) {
  const existing = Array.from(animationRows.querySelectorAll(".animation-row")).find((row) => row.querySelector('[name="animName"]').value === animation.name);
  if (existing) existing.remove();
  addAnimationRow(animation);
  previewAnimationSelect.value = animation.name;
  restartPreview();
  setSpriteLabStatus(`${animation.name} 상태에 현재 시트 테스트 값을 적용했습니다.`);
}

function readLayoutForm() {
  const layout = {};
  layoutRows.querySelectorAll(".layout-row").forEach((row) => {
    layout[row.dataset.target] = {
      x: Number(row.querySelector('[name="x"]').value),
      y: Number(row.querySelector('[name="y"]').value),
      scale: Number(row.querySelector('[name="scale"]').value),
      origin: row.querySelector('[name="origin"]').value,
    };
  });
  return layout;
}

async function loadLayout() {
  const data = await requestJson("/api/layout");
  renderLayoutRows(data.layout);
  setLayoutStatus("Layout 값을 불러왔습니다.");
}

async function saveLayout(event) {
  event.preventDefault();
  const data = await requestJson("/api/layout", {
    method: "PUT",
    body: JSON.stringify({ layout: readLayoutForm() }),
  });
  renderLayoutRows(data.layout);
  setLayoutStatus("Layout을 저장했습니다. 게임 새로고침 후 반영됩니다.");
}

async function resetLayout() {
  const data = await requestJson("/api/layout", {
    method: "PUT",
    body: JSON.stringify({ layout: getDefaultLayout() }),
  });
  renderLayoutRows(data.layout);
  setLayoutStatus("Layout을 초기화했습니다.");
}

function getDefaultAnimations() {
  return [
    { name: "idle", columns: 8, rows: 8, frames: 61, startFrame: 0, frameMs: 70, mode: "pingpong", frameWidth: 256, frameHeight: 197, scale: 1, offsetX: 0, offsetY: 0 },
    { name: "damage", columns: 8, rows: 8, frames: 12, startFrame: 0, frameMs: 55, mode: "once", frameWidth: 256, frameHeight: 197, scale: 1, offsetX: 0, offsetY: 0 },
    { name: "attack", columns: 8, rows: 8, frames: 20, startFrame: 0, frameMs: 80, mode: "once", frameWidth: 256, frameHeight: 197, scale: 1, offsetX: 0, offsetY: 0 },
  ];
}

function addAnimationRow(animation = {}) {
  const row = document.createElement("div");
  row.className = "animation-row";
  row.innerHTML = `
    <label><span>모션</span><select name="animName" class="admin-input">
      <option value="idle">Idle</option>
      <option value="damage">Damage</option>
      <option value="attack">Attack</option>
    </select></label>
    <label><span>Cols</span><input name="columns" class="admin-input" type="number" min="1" value="${animation.columns || 8}" /></label>
    <label><span>Rows</span><input name="rows" class="admin-input" type="number" min="1" value="${animation.rows || 8}" /></label>
    <label><span>Frames</span><input name="frames" class="admin-input" type="number" min="1" value="${animation.frames || 61}" /></label>
    <label><span>Start</span><input name="startFrame" class="admin-input" type="number" min="0" value="${animation.startFrame || 0}" /></label>
    <label><span>ms</span><input name="frameMs" class="admin-input" type="number" min="24" value="${animation.frameMs || 70}" /></label>
    <label><span>재생</span><select name="mode" class="admin-input">
      <option value="pingpong">Pingpong</option>
      <option value="once">Once</option>
    </select></label>
    <label class="animation-url"><span>Image URL</span><input name="imageUrl" class="admin-input" type="text" value="${animation.imageUrl || ""}" placeholder="비우면 캐릭터 기본 이미지" /></label>
    <label><span>W</span><input name="frameWidth" class="admin-input" type="number" min="16" value="${animation.frameWidth || 256}" /></label>
    <label><span>H</span><input name="frameHeight" class="admin-input" type="number" min="16" value="${animation.frameHeight || 197}" /></label>
    <label><span>Scale</span><input name="scale" class="admin-input" type="number" min="0.1" max="5" step="0.1" value="${animation.scale || 1}" /></label>
    <label><span>X</span><input name="offsetX" class="admin-input" type="number" value="${animation.offsetX || 0}" /></label>
    <label><span>Y</span><input name="offsetY" class="admin-input" type="number" value="${animation.offsetY || 0}" /></label>
    <button class="admin-button tiny danger" type="button">삭제</button>
  `;
  row.querySelector('[name="animName"]').value = animation.name || "idle";
  row.querySelector('[name="mode"]').value = animation.mode === "once" ? "once" : "pingpong";
  row.querySelector(".danger").addEventListener("click", () => {
    row.remove();
    restartPreview();
  });
  row.querySelectorAll("input, select").forEach((input) => input.addEventListener("input", restartPreview));
  animationRows.append(row);
  restartPreview();
}

function readCharacterForm() {
  const animations = Array.from(animationRows.querySelectorAll(".animation-row")).map((row) => ({
    name: row.querySelector('[name="animName"]').value,
    columns: Number(row.querySelector('[name="columns"]').value),
    rows: Number(row.querySelector('[name="rows"]').value),
    frames: Number(row.querySelector('[name="frames"]').value),
    startFrame: Number(row.querySelector('[name="startFrame"]').value),
    frameMs: Number(row.querySelector('[name="frameMs"]').value),
    mode: row.querySelector('[name="mode"]').value,
    imageUrl: row.querySelector('[name="imageUrl"]').value,
    frameWidth: Number(row.querySelector('[name="frameWidth"]').value),
    frameHeight: Number(row.querySelector('[name="frameHeight"]').value),
    scale: Number(row.querySelector('[name="scale"]').value),
    offsetX: Number(row.querySelector('[name="offsetX"]').value),
    offsetY: Number(row.querySelector('[name="offsetY"]').value),
  }));

  return {
    name: characterForm.elements.name.value,
    role: characterForm.elements.role.value,
    hp: Number(characterForm.elements.hp.value),
    turns: Number(characterForm.elements.turns.value),
    themeA: characterForm.elements.themeA.value,
    themeB: characterForm.elements.themeB.value,
    active: characterForm.elements.active.checked,
    imageUrl: characterForm.elements.imageUrl.value,
    animations,
  };
}

function writeCharacterForm(character) {
  characterForm.elements.name.value = character.name || "";
  characterForm.elements.role.value = character.role || "monster";
  characterForm.elements.hp.value = character.hp || 1200;
  characterForm.elements.turns.value = character.turns || 3;
  characterForm.elements.themeA.value = character.themeA || "#ff6540";
  characterForm.elements.themeB.value = character.themeB || "#7fd0ff";
  characterForm.elements.active.checked = Boolean(character.active);
  characterForm.elements.imageUrl.value = character.imageUrl || "";
  animationRows.innerHTML = "";
  (character.animations?.length ? character.animations : getDefaultAnimations()).forEach(addAnimationRow);
  writeLabAnimation(character.animations?.[0] || getDefaultAnimations()[0]);
  restartPreview();
}

function clearCharacterForm() {
  editorState.selectedCharacterId = null;
  updateCharacterButton.disabled = true;
  writeCharacterForm({
    name: "Flame Dragon Test",
    role: "monster",
    hp: 1200,
    turns: 3,
    themeA: "#ff6540",
    themeB: "#7fd0ff",
    active: false,
    imageUrl: "assets/monsters/sprite_sheet_256x197_monster_fire.png",
    animations: getDefaultAnimations(),
  });
  renderCharacterList();
  setCharacterStatus("새 캐릭터를 편집합니다.");
}

async function loadCharacters() {
  const data = await requestJson("/api/characters");
  editorState.characters = data.characters;
  renderCharacterList();
}

function renderCharacterList() {
  characterList.innerHTML = "";
  characterTableBody.innerHTML = "";
  characterCount.textContent = `${editorState.characters.length} characters`;

  if (editorState.characters.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = `<td class="empty-row" colspan="8">저장된 캐릭터가 없습니다.</td>`;
    characterTableBody.append(row);
    return;
  }

  editorState.characters.forEach((character) => {
    const tableRow = document.createElement("tr");
    tableRow.className = `${character.id === editorState.selectedCharacterId ? "selected" : ""} ${character.active ? "active" : ""}`;
    tableRow.innerHTML = `
      <td></td>
      <td><strong></strong></td>
      <td></td>
      <td></td>
      <td></td>
      <td></td>
      <td><span class="asset-path"></span></td>
      <td><div class="shape-actions"></div></td>
    `;

    const activeToggle = document.createElement("input");
    activeToggle.type = "checkbox";
    activeToggle.checked = Boolean(character.active);
    activeToggle.title = "게임에 사용";
    activeToggle.addEventListener("change", () => toggleCharacterActive(character, activeToggle.checked));
    tableRow.children[0].append(activeToggle);
    tableRow.querySelector("strong").textContent = character.name;
    tableRow.children[2].textContent = character.role;
    tableRow.children[3].textContent = character.hp;
    tableRow.children[4].textContent = character.turns;
    tableRow.children[5].textContent = character.animations.length;
    tableRow.querySelector(".asset-path").textContent = character.imageUrl;

    const tableActions = tableRow.querySelector(".shape-actions");
    tableActions.append(createCharacterActionButton("편집", "secondary", () => selectCharacter(character)));
    tableActions.append(createCharacterActionButton("삭제", "danger", () => deleteCharacter(character)));
    characterTableBody.append(tableRow);

    const card = document.createElement("article");
    card.className = `character-card ${character.id === editorState.selectedCharacterId ? "selected" : ""} ${character.active ? "active" : ""}`;
    const title = document.createElement("strong");
    title.textContent = character.name;
    const detail = document.createElement("small");
    detail.textContent = `${character.active ? "ACTIVE / " : ""}${character.role} / ${character.animations.length} motions / ${character.imageUrl}`;
    const actions = document.createElement("div");
    actions.className = "shape-actions";
    const select = document.createElement("button");
    select.className = "admin-button tiny secondary";
    select.type = "button";
    select.textContent = "편집";
    select.addEventListener("click", () => selectCharacter(character));
    const remove = document.createElement("button");
    remove.className = "admin-button tiny danger";
    remove.type = "button";
    remove.textContent = "삭제";
    remove.addEventListener("click", () => deleteCharacter(character));
    actions.append(select, remove);
    card.append(title, detail, actions);
    characterList.append(card);
  });
}

function createCharacterActionButton(label, variant, onClick) {
  const button = document.createElement("button");
  button.className = `admin-button tiny ${variant}`;
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

async function toggleCharacterActive(character, active) {
  await requestJson(`/api/characters/${character.id}`, {
    method: "PUT",
    body: JSON.stringify({ active }),
  });
  setCharacterStatus(`${character.name} ${active ? "게임에 사용" : "사용 해제"}`);
  await loadCharacters();
}

async function syncSelectedCharacterActive() {
  if (!editorState.selectedCharacterId) return;
  const character = editorState.characters.find((item) => item.id === editorState.selectedCharacterId);
  if (!character) return;
  await toggleCharacterActive(character, characterForm.elements.active.checked);
}

function selectCharacter(character) {
  editorState.selectedCharacterId = character.id;
  updateCharacterButton.disabled = false;
  writeCharacterForm(character);
  renderCharacterList();
  setCharacterStatus(`${character.name} 선택됨`);
}

async function saveCharacter(event) {
  event.preventDefault();
  const data = await requestJson("/api/characters", {
    method: "POST",
    body: JSON.stringify(readCharacterForm()),
  });
  editorState.selectedCharacterId = data.character.id;
  updateCharacterButton.disabled = false;
  setCharacterStatus("캐릭터를 저장했습니다.");
  await loadCharacters();
}

async function updateCharacter() {
  if (!editorState.selectedCharacterId) return;
  await requestJson(`/api/characters/${editorState.selectedCharacterId}`, {
    method: "PUT",
    body: JSON.stringify(readCharacterForm()),
  });
  setCharacterStatus("캐릭터를 수정했습니다.");
  await loadCharacters();
}

async function deleteCharacter(character) {
  await requestJson(`/api/characters/${character.id}`, { method: "DELETE" });
  if (editorState.selectedCharacterId === character.id) clearCharacterForm();
  setCharacterStatus("캐릭터를 삭제했습니다.");
  await loadCharacters();
}

async function copyAsset() {
  const data = await requestJson("/api/assets/copy", {
    method: "POST",
    body: JSON.stringify({ sourcePath: sourceImagePath.value }),
  });
  characterForm.elements.imageUrl.value = data.imageUrl;
  if (data.asset) {
    editorState.assets = [data.asset, ...editorState.assets.filter((asset) => asset.url !== data.asset.url)];
    renderAssets();
    assetSelect.value = data.asset.url;
    updateSheetMeta();
  }
  setCharacterStatus(`이미지를 복사했습니다: ${data.imageUrl}`);
  restartPreview();
}

function getPreviewAnimation() {
  const character = readCharacterForm();
  const selected = previewAnimationSelect.value || character.animations[0]?.name;
  return character.animations.find((animation) => animation.name === selected) || character.animations[0];
}

function refreshPreviewOptions() {
  const current = previewAnimationSelect.value;
  const animations = readCharacterForm().animations;
  previewAnimationSelect.innerHTML = "";
  animations.forEach((animation) => {
    const option = document.createElement("option");
    option.value = animation.name;
    option.textContent = animation.name;
    previewAnimationSelect.append(option);
  });
  if (animations.some((animation) => animation.name === current)) previewAnimationSelect.value = current;
}

function restartPreview() {
  window.clearInterval(editorState.previewTimer);
  editorState.previewTimer = null;
  editorState.previewFrame = 0;
  editorState.previewDirection = 1;
  refreshPreviewOptions();
  const character = readCharacterForm();
  const animation = getPreviewAnimation() || readLabAnimation("idle");
  const imageUrl = animation.imageUrl || character.imageUrl;
  if (!imageUrl || !animation) {
    characterPreviewSprite.style.backgroundImage = "none";
    characterPreviewSprite.textContent = "No image";
    characterPreviewSprite.classList.add("empty");
    setSpriteLabStatus("프리뷰할 이미지 URL이 없습니다.");
    return;
  }
  characterPreviewSprite.textContent = "";
  characterPreviewSprite.classList.remove("empty");
  characterPreviewSprite.style.backgroundImage = `url("${imageUrl}")`;
  characterPreviewSprite.style.width = `${animation.frameWidth || 256}px`;
  characterPreviewSprite.style.height = `${animation.frameHeight || 197}px`;
  characterPreviewSprite.style.backgroundSize = `${animation.columns * 100}% ${animation.rows * 100}%`;
  characterPreviewSprite.style.transform = `translate(${animation.offsetX}px, ${animation.offsetY}px) scale(${animation.scale})`;
  characterPreviewSprite.onload = null;
  const probe = new Image();
  probe.onload = () => setSpriteLabStatus(`${imageUrl} 프리뷰 중`);
  probe.onerror = () => {
    characterPreviewSprite.style.backgroundImage = "none";
    characterPreviewSprite.textContent = "Image load failed";
    characterPreviewSprite.classList.add("empty");
    setSpriteLabStatus(`이미지를 불러오지 못했습니다: ${imageUrl}`);
  };
  probe.src = imageUrl;
  setPreviewFrame(0, animation);
  renderFrameStrip();
  editorState.previewTimer = window.setInterval(() => tickPreview(animation), animation.frameMs);
}

function tickPreview(animation) {
  if (animation.mode === "pingpong") {
    editorState.previewFrame += editorState.previewDirection;
    if (editorState.previewFrame >= animation.frames - 1) {
      editorState.previewFrame = animation.frames - 1;
      editorState.previewDirection = -1;
    } else if (editorState.previewFrame <= 0) {
      editorState.previewFrame = 0;
      editorState.previewDirection = 1;
    }
  } else {
    editorState.previewFrame += 1;
    if (editorState.previewFrame >= animation.frames) {
      editorState.previewFrame = animation.mode === "once" ? animation.frames - 1 : 0;
    }
  }
  setPreviewFrame(editorState.previewFrame, animation);
}

function setPreviewFrame(frame, animation) {
  const actualFrame = (Number(animation.startFrame) || 0) + frame;
  const col = actualFrame % animation.columns;
  const row = Math.floor(actualFrame / animation.columns);
  const x = animation.columns === 1 ? 0 : (col / (animation.columns - 1)) * 100;
  const y = animation.rows === 1 ? 0 : (row / (animation.rows - 1)) * 100;
  characterPreviewSprite.style.backgroundPosition = `${x}% ${y}%`;
  if (sheetCurrentFrame) {
    sheetCurrentFrame.textContent = `${actualFrame + 1} (${frame + 1} / ${animation.frames || 1})`;
  }
  if (frameStrip) {
    frameStrip.querySelectorAll(".frame-thumb").forEach((thumb, index) => {
      thumb.classList.toggle("active", index === frame);
    });
  }
}

function showFileModeNotice() {
  const message = `DB tools need the local server. Open ${ADMIN_SERVER_URL}`;
  setStatus(message);
  setBalanceStatus(message);
  setLayoutStatus(message);
  setCharacterStatus(message);
  setSpriteLabStatus(message);
}

document.querySelectorAll(".admin-tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach((tab) => tab.classList.remove("active"));
    document.querySelectorAll(".admin-panel").forEach((panel) => panel.classList.remove("active"));
    button.classList.add("active");
    document.querySelector(`#${button.dataset.tab}Tab`).classList.add("active");
  });
});

saveShapeButton.addEventListener("click", saveShape);
updateShapeButton.addEventListener("click", updateShape);
clearShapeButton.addEventListener("click", clearEditor);
balanceForm.addEventListener("submit", saveBalance);
reloadBalanceButton.addEventListener("click", loadBalance);
layoutForm.addEventListener("submit", saveLayout);
reloadLayoutButton.addEventListener("click", loadLayout);
resetLayoutButton.addEventListener("click", resetLayout);
characterForm.addEventListener("submit", saveCharacter);
updateCharacterButton.addEventListener("click", updateCharacter);
addAnimationButton.addEventListener("click", () => addAnimationRow({ name: "damage", columns: 8, rows: 8, frames: 12, frameMs: 70, mode: "once", frameWidth: 256, frameHeight: 197, scale: 1 }));
copyAssetButton.addEventListener("click", () => copyAsset().catch((error) => setCharacterStatus(error.message)));
newCharacterButton.addEventListener("click", clearCharacterForm);
refreshAssetsButton.addEventListener("click", () => loadAssets().catch((error) => setSpriteLabStatus(error.message)));
useAssetButton.addEventListener("click", useSelectedAsset);
assetSelect.addEventListener("change", useSelectedAsset);
applyIdleButton.addEventListener("click", () => upsertAnimation(readLabAnimation("idle")));
applyAttackButton.addEventListener("click", () => upsertAnimation(readLabAnimation("attack")));
applyDamageButton.addEventListener("click", () => upsertAnimation(readLabAnimation("damage")));
Object.values(labInputs).forEach((input) => {
  input.addEventListener("input", () => {
    updateSheetMeta();
    restartPreview();
  });
});
previewAnimationSelect.addEventListener("change", restartPreview);
characterForm.addEventListener("input", restartPreview);
characterForm.elements.active.addEventListener("change", () => {
  syncSelectedCharacterActive().catch((error) => setCharacterStatus(error.message));
});

renderCanvas();
clearCharacterForm();
if (isFileMode) {
  showFileModeNotice();
} else {
  loadShapes().catch((error) => setStatus(error.message));
  loadBalance().catch((error) => setBalanceStatus(error.message));
  loadLayout().catch((error) => setLayoutStatus(error.message));
  loadAssets().catch((error) => setSpriteLabStatus(error.message));
  loadCharacters().catch((error) => setCharacterStatus(error.message));
}
