const weekList = document.querySelector("#week-list");
const historyList = document.querySelector("#history-list");
const weekEmpty = document.querySelector("#week-empty");
const historyEmpty = document.querySelector("#history-empty");
const weekRange = document.querySelector("#week-range");
const weekStage = document.querySelector("#week-stage");
const weekPane = document.querySelector("#week-pane");
const historyPane = document.querySelector("#history-pane");
const tabWeek = document.querySelector("#tab-week");
const tabHistory = document.querySelector("#tab-history");
const stickerTray = document.querySelector("#sticker-tray");
const stickerGallery = document.querySelector("#sticker-gallery");
const galleryGrid = document.querySelector("#gallery-grid");
const galleryClose = document.querySelector("#gallery-close");

const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const COLORS = ["#e07a5f", "#5f8f78", "#e6b356", "#7aa2c4"];
const PAPERS = ["#fff3c4", "#ffe4d6", "#d5efc2", "#fde4ef", "#e4eefb", "#cfe8d6"];
const DEFAULT_PALETTE = ["⭐", "❤️", "🌸", "🌈", "✨", "🎀", "🍀", "🍓", "☀️", "🌙", "🦋", "🐱", "🎵", "💪", "✅", "🔥"];
const GALLERY = [
  "⭐", "❤️", "🌸", "🌈", "✨", "🎀", "🍀", "🍓", "☀️", "🌙", "🦋", "🐱", "🎵", "💪", "✅", "🔥",
  "🌼", "🌻", "🌷", "🍒", "🍉", "🍋", "🧸", "🐶", "🐰", "🦄", "🐸", "🐧", "🌊", "❄️", "⚡", "☁️",
  "🎈", "🎁", "📌", "📎", "💡", "📚", "☕", "🍪", "🧁", "🍩", "🎯", "🏆", "💎", "🩷", "🧡", "💛",
  "💚", "💙", "💜", "🤍", "🖤", "😴", "😊", "🥳", "😌", "🙌", "👍", "👀", "💬", "📝", "📅", "🚀",
];

function startOfWeek(date) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const shift = (day.getDay() + 6) % 7;
  day.setDate(day.getDate() - shift);
  return day;
}

function weekKey(date) {
  const start = startOfWeek(date);
  const month = String(start.getMonth() + 1).padStart(2, "0");
  const day = String(start.getDate()).padStart(2, "0");
  return `${start.getFullYear()}-${month}-${day}`;
}

function formatRange(start) {
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${MONTHS[start.getMonth()]}`;
  }
  return `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]}`;
}

function show(tab) {
  const onWeek = tab === "week";
  weekPane.hidden = !onWeek;
  historyPane.hidden = onWeek;
  tabWeek.setAttribute("aria-selected", onWeek ? "true" : "false");
  tabHistory.setAttribute("aria-selected", onWeek ? "false" : "true");
  const pane = onWeek ? weekPane : historyPane;
  pane.classList.remove("enter");
  void pane.offsetWidth;
  pane.classList.add("enter");
}

function hash(id) {
  let value = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    value ^= id.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function boardWidth() {
  const app = document.querySelector(".app");
  return Math.max(320, (app ? app.clientWidth : 960) - 8);
}

function look(id) {
  const value = hash(id);
  return {
    rot: ((value >>> 16) % 13) - 6,
    paper: PAPERS[(value >>> 20) % PAPERS.length],
  };
}

function layout(group) {
  const width = boardWidth();
  const cardWidth = Math.min(230, width * 0.46);
  const maxX = Math.max(8, width - cardWidth - 8);
  const ordered = [...group].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  const spots = [];
  ordered.forEach((item) => {
    const style = look(item.id);
    const paper = item.paper || style.paper;
    if (Number.isFinite(item.x) && Number.isFinite(item.y)) {
      spots.push({ id: item.id, x: item.x, y: item.y, rot: style.rot, paper });
      return;
    }
    let x = hash(item.id) % maxX;
    let y = 12 + ((hash(item.id) >>> 8) % 280);
    for (let step = 0; step < 48; step += 1) {
      const blocked = spots.some((spot) => Math.abs(spot.x - x) < cardWidth * 0.82 && Math.abs(spot.y - y) < 100);
      if (!blocked) break;
      const angle = step * 2.15;
      const radius = 36 + step * 22;
      x = Math.min(maxX, Math.max(8, (hash(item.id) % maxX) + Math.cos(angle) * radius));
      y = Math.max(8, 12 + ((hash(item.id) >>> 8) % 220) + Math.sin(angle) * radius * 0.65);
    }
    item.x = x;
    item.y = y;
    spots.push({ id: item.id, x, y, rot: style.rot, paper });
  });
  const height = Math.max(window.innerHeight * 0.60, ...spots.map((spot) => spot.y + 170), 300);
  return { spots, height };
}

function cardElement(item, spot) {
  const card = document.createElement("article");
  card.className = "card";
  card.dataset.id = item.id;
  card.style.left = `${spot.x}px`;
  card.style.top = `${spot.y}px`;
  card.style.setProperty("--r", `${spot.rot}deg`);
  card.style.setProperty("--paper", spot.paper);
  const text = document.createElement("p");
  text.textContent = item.text;
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove";
  remove.setAttribute("aria-label", "Удалить");
  remove.textContent = "×";
  remove.addEventListener("click", (event) => {
    event.stopPropagation();
    removeItem(item.id);
  });
  card.addEventListener("pointerdown", (event) => startDrag(event, card, item));
  card.addEventListener("click", (event) => {
    if (placingEmoji) {
      event.stopPropagation();
      placeFromEvent(event);
      return;
    }
    if (card.dataset.dragged === "1") {
      card.dataset.dragged = "";
      event.stopPropagation();
      return;
    }
    openCard(card, item);
  });
  text.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      text.blur();
    }
  });
  text.addEventListener("blur", () => closeCard(card, item));
  card.append(text, remove);
  return card;
}

function openCard(card, item) {
  document.querySelectorAll(".card.selected").forEach((other) => {
    if (other === card) return;
    other.classList.remove("selected");
    const otherText = other.querySelector("p");
    otherText.contentEditable = "false";
  });
  card.classList.add("selected");
  const text = card.querySelector("p");
  if (text.contentEditable === "true") return;
  text.contentEditable = "true";
  text.focus();
  const range = document.createRange();
  range.selectNodeContents(text);
  range.collapse(false);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  item.editing = true;
}

async function closeCard(card, item) {
  const text = card.querySelector("p");
  const next = text.textContent.trim();
  text.contentEditable = "false";
  if (!item.saved) {
    if (!next) {
      items = items.filter((entry) => entry.id !== item.id);
      render();
      return;
    }
    item.text = next;
    const response = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: item.id,
        text: next,
        createdAt: item.createdAt,
        x: item.x,
        y: item.y,
        paper: item.paper,
      }),
    });
    if (!response.ok) {
      items = items.filter((entry) => entry.id !== item.id);
      render();
      return;
    }
    item.saved = true;
    return;
  }
  if (!next) {
    text.textContent = item.text;
    return;
  }
  if (next === item.text) return;
  const response = await fetch(`/api/items/${encodeURIComponent(item.id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: next }),
  });
  if (!response.ok) {
    text.textContent = item.text;
    return;
  }
  item.text = next;
}

function startDrag(event, card, item) {
  if (event.button !== 0) return;
  if (placingEmoji) return;
  if (event.target.closest(".remove")) return;
  if (card.classList.contains("selected") && event.target.closest("p")) return;
  const board = card.parentElement;
  const originX = event.clientX;
  const originY = event.clientY;
  const offsetX = event.clientX - card.offsetLeft;
  const offsetY = event.clientY - card.offsetTop;
  let moved = false;
  card.setPointerCapture(event.pointerId);

  function move(moveEvent) {
    if (Math.abs(moveEvent.clientX - originX) + Math.abs(moveEvent.clientY - originY) > 6) {
      moved = true;
      card.classList.add("dragging");
    }
    if (!moved) return;
    item.x = Math.max(0, moveEvent.clientX - offsetX);
    item.y = Math.max(0, moveEvent.clientY - offsetY);
    card.style.left = `${item.x}px`;
    card.style.top = `${item.y}px`;
    const needed = item.y + 180;
    if (needed > board.clientHeight) board.style.height = `${needed}px`;
  }

  function end() {
    card.removeEventListener("pointermove", move);
    card.removeEventListener("pointerup", end);
    card.classList.remove("dragging");
    if (moved) {
      card.dataset.dragged = "1";
      savePosition(item);
    }
  }

  card.addEventListener("pointermove", move);
  card.addEventListener("pointerup", end);
}

async function savePosition(item) {
  if (!item.saved) return;
  await fetch(`/api/items/${encodeURIComponent(item.id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ x: item.x, y: item.y }),
  });
}

function burst(card) {
  const board = card.parentElement;
  for (let i = 0; i < 8; i += 1) {
    const dot = document.createElement("span");
    dot.className = "burst";
    const angle = (Math.PI * 2 * i) / 8;
    dot.style.background = COLORS[i % COLORS.length];
    dot.style.left = `${card.offsetLeft + card.offsetWidth / 2}px`;
    dot.style.top = `${card.offsetTop + 18}px`;
    dot.style.setProperty("--x", `${Math.cos(angle) * 48}px`);
    dot.style.setProperty("--y", `${Math.sin(angle) * 36}px`);
    board.append(dot);
    setTimeout(() => dot.remove(), 740);
  }
}

let items = [];
let stickers = [];
let palette = [...DEFAULT_PALETTE];
let placingEmoji = "";

function render() {
  const now = new Date();
  const current = weekKey(now);
  weekRange.textContent = formatRange(startOfWeek(now));

  const currentItems = items.filter((item) => weekKey(new Date(item.createdAt)) === current);
  const currentLayout = layout(currentItems);
  const spotById = new Map(currentLayout.spots.map((spot) => [spot.id, spot]));
  weekList.className = "board";
  weekList.style.height = `${currentLayout.height}px`;
  const currentStickers = stickers.filter((sticker) => weekKey(new Date(sticker.createdAt)) === current);
  weekList.replaceChildren(
    ...currentItems.map((item) => cardElement(item, spotById.get(item.id))),
    ...currentStickers.map((sticker) => stickerElement(sticker)),
  );
  weekEmpty.hidden = currentItems.length > 0 || currentStickers.length > 0;
  weekList.style.height = `${Math.max(currentLayout.height, ...currentStickers.map((sticker) => (sticker.y || 0) + 80), 300)}px`;

  const groups = new Map();
  items.forEach((item) => {
    const key = weekKey(new Date(item.createdAt));
    if (key === current) return;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  const blocks = [...groups.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([key, group]) => {
      const block = document.createElement("section");
      block.className = "week-block";
      const title = document.createElement("h2");
      const [year, month, day] = key.split("-").map(Number);
      title.textContent = formatRange(new Date(year, month - 1, day));
      const groupLayout = layout(group);
      const groupSpots = new Map(groupLayout.spots.map((spot) => [spot.id, spot]));
      const list = document.createElement("div");
      list.className = "board";
      list.style.height = `${groupLayout.height}px`;
      list.append(...group.map((item) => cardElement(item, groupSpots.get(item.id))));
      block.append(title, list);
      return block;
    });
  historyList.replaceChildren(...blocks);
  historyEmpty.hidden = blocks.length > 0;
}

async function load() {
  const [itemsResponse, stickersResponse, paletteResponse] = await Promise.all([
    fetch("/api/items"),
    fetch("/api/stickers"),
    fetch("/api/palette"),
  ]);
  const payload = await itemsResponse.json();
  const stickerPayload = stickersResponse.ok ? await stickersResponse.json() : { stickers: [] };
  const palettePayload = paletteResponse.ok ? await paletteResponse.json() : { palette: DEFAULT_PALETTE };
  items = Array.isArray(payload.items) ? payload.items : [];
  stickers = Array.isArray(stickerPayload.stickers) ? stickerPayload.stickers : [];
  palette = Array.isArray(palettePayload.palette) && palettePayload.palette.length
    ? palettePayload.palette
    : [...DEFAULT_PALETTE];
  items.forEach((item) => { item.saved = true; });
  stickers.forEach((sticker) => { sticker.saved = true; });
  items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  await pruneOldStickers();
  renderTray();
  render();
}

function nextPaper() {
  const newest = items.reduce((latest, item) => {
    if (!latest || item.createdAt > latest.createdAt) return item;
    return latest;
  }, null);
  const previous = newest ? (newest.paper || look(newest.id).paper) : "";
  const start = items.length % PAPERS.length;
  for (let step = 0; step < PAPERS.length; step += 1) {
    const paper = PAPERS[(start + step) % PAPERS.length];
    if (paper !== previous) return paper;
  }
  return PAPERS[0];
}

function addSticker(x, y) {
  document.querySelectorAll(".card.selected").forEach((card) => {
    card.classList.remove("selected");
    const text = card.querySelector("p");
    if (text) text.contentEditable = "false";
  });
  const item = {
    id: crypto.randomUUID(),
    text: "",
    createdAt: new Date().toISOString(),
    x,
    y,
    paper: nextPaper(),
    saved: false,
  };
  items.unshift(item);
  render();
  const card = weekList.querySelector(`[data-id="${item.id}"]`);
  if (!card) return;
  card.classList.add("pop");
  burst(card);
  openCard(card, item);
}

function boardPoint(event) {
  const rect = weekList.getBoundingClientRect();
  return {
    x: Math.max(8, event.clientX - rect.left - 24),
    y: Math.max(8, event.clientY - rect.top - 16),
  };
}

function placeFromEvent(event) {
  if (!placingEmoji) return;
  const point = boardPoint(event);
  const emoji = placingEmoji;
  setPlacing("");
  placeDecal(emoji, point.x, point.y);
}

weekStage.addEventListener("click", (event) => {
  if (placingEmoji) {
    event.stopPropagation();
    placeFromEvent(event);
    return;
  }
  if (event.target.closest(".card") || event.target.closest(".decal")) return;
  event.stopPropagation();
  const point = boardPoint(event);
  addSticker(point.x, point.y);
});

async function removeItem(id) {
  const response = await fetch(`/api/items/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!response.ok) return;
  items = items.filter((item) => item.id !== id);
  render();
}

document.addEventListener("click", (event) => {
  if (event.target.closest(".card") || event.target.closest(".decal") || event.target.closest(".tray") || event.target.closest(".gallery")) return;
  document.querySelectorAll(".card.selected").forEach((card) => {
    card.classList.remove("selected");
    card.querySelector("p").contentEditable = "false";
  });
  document.querySelectorAll(".decal.selected").forEach((decal) => {
    decal.classList.remove("selected");
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  setPlacing("");
  closeGallery();
});

tabWeek.addEventListener("click", () => show("week"));
tabHistory.addEventListener("click", () => {
  setPlacing("");
  show("history");
});

function setPlacing(emoji) {
  placingEmoji = emoji;
  weekStage.classList.toggle("placing", Boolean(emoji));
  stickerTray.querySelectorAll("button").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.emoji === emoji ? "true" : "false");
  });
}

function renderTray() {
  const nodes = palette.map((emoji) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.emoji = emoji;
    button.textContent = emoji;
    button.setAttribute("aria-label", `Наклейка ${emoji}`);
    button.setAttribute("aria-pressed", placingEmoji === emoji ? "true" : "false");
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      setPlacing(placingEmoji === emoji ? "" : emoji);
    });
    return button;
  });
  const add = document.createElement("button");
  add.type = "button";
  add.className = "tray-tool";
  add.textContent = "+";
  add.setAttribute("aria-label", "Добавить наклейку из галереи");
  add.addEventListener("click", (event) => {
    event.stopPropagation();
    openGallery();
  });
  stickerTray.replaceChildren(...nodes, add);
}

function openGallery() {
  setPlacing("");
  renderGallery();
  stickerGallery.hidden = false;
}

function closeGallery() {
  stickerGallery.hidden = true;
}

function renderGallery() {
  galleryGrid.replaceChildren(...GALLERY.map((emoji) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = emoji;
    const onPanel = palette.includes(emoji);
    button.setAttribute("aria-label", onPanel ? `Убрать ${emoji} с панели` : `Добавить ${emoji}`);
    button.setAttribute("aria-pressed", onPanel ? "true" : "false");
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (palette.includes(emoji)) {
        removeFromPalette(emoji);
        return;
      }
      addToPalette(emoji);
    });
    return button;
  }));
}

let paletteSave = Promise.resolve();

function savePalette() {
  paletteSave = paletteSave.then(() => fetch("/api/palette", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ palette }),
  }));
  return paletteSave;
}

async function addToPalette(emoji) {
  if (palette.includes(emoji)) return;
  palette = [...palette, emoji];
  renderTray();
  renderGallery();
  await savePalette();
}

async function removeFromPalette(emoji) {
  palette = palette.filter((entry) => entry !== emoji);
  if (placingEmoji === emoji) setPlacing("");
  renderTray();
  renderGallery();
  await savePalette();
}

async function pruneOldStickers() {
  const current = weekKey(new Date());
  const stale = stickers.filter((sticker) => weekKey(new Date(sticker.createdAt)) !== current);
  if (!stale.length) {
    stickers = stickers.filter((sticker) => weekKey(new Date(sticker.createdAt)) === current);
    return;
  }
  stickers = stickers.filter((sticker) => weekKey(new Date(sticker.createdAt)) === current);
  await Promise.all(stale.map((sticker) => fetch(`/api/stickers/${encodeURIComponent(sticker.id)}`, { method: "DELETE" })));
}

function stickerElement(sticker) {
  const decal = document.createElement("button");
  decal.type = "button";
  decal.className = "decal";
  decal.dataset.id = sticker.id;
  decal.style.left = `${sticker.x || 0}px`;
  decal.style.top = `${sticker.y || 0}px`;
  decal.style.setProperty("--r", `${sticker.rot || 0}deg`);
  decal.textContent = sticker.emoji;
  const remove = document.createElement("span");
  remove.className = "remove";
  remove.setAttribute("aria-label", "Удалить наклейку");
  remove.textContent = "×";
  remove.addEventListener("click", (event) => {
    event.stopPropagation();
    removeSticker(sticker.id);
  });
  decal.addEventListener("pointerdown", (event) => startStickerDrag(event, decal, sticker));
  decal.addEventListener("click", (event) => {
    event.stopPropagation();
    if (placingEmoji) {
      placeFromEvent(event);
      return;
    }
    if (decal.dataset.dragged === "1") {
      decal.dataset.dragged = "";
      return;
    }
    document.querySelectorAll(".decal.selected").forEach((other) => {
      if (other !== decal) other.classList.remove("selected");
    });
    decal.classList.toggle("selected");
  });
  decal.append(remove);
  return decal;
}

function startStickerDrag(event, decal, sticker) {
  if (event.button !== 0) return;
  if (placingEmoji) return;
  if (event.target.closest(".remove")) return;
  const board = decal.parentElement;
  const originX = event.clientX;
  const originY = event.clientY;
  const offsetX = event.clientX - decal.offsetLeft;
  const offsetY = event.clientY - decal.offsetTop;
  let moved = false;
  decal.setPointerCapture(event.pointerId);

  function move(moveEvent) {
    if (Math.abs(moveEvent.clientX - originX) + Math.abs(moveEvent.clientY - originY) > 6) {
      moved = true;
      decal.classList.add("dragging");
    }
    if (!moved) return;
    sticker.x = Math.max(0, moveEvent.clientX - offsetX);
    sticker.y = Math.max(0, moveEvent.clientY - offsetY);
    decal.style.left = `${sticker.x}px`;
    decal.style.top = `${sticker.y}px`;
    const needed = sticker.y + 80;
    if (needed > board.clientHeight) board.style.height = `${needed}px`;
  }

  function end() {
    decal.removeEventListener("pointermove", move);
    decal.removeEventListener("pointerup", end);
    decal.classList.remove("dragging");
    if (moved) {
      decal.dataset.dragged = "1";
      saveStickerPosition(sticker);
    }
  }

  decal.addEventListener("pointermove", move);
  decal.addEventListener("pointerup", end);
}

async function placeDecal(emoji, x, y) {
  const sticker = {
    id: crypto.randomUUID(),
    emoji,
    createdAt: new Date().toISOString(),
    x,
    y,
    rot: ((hash(emoji + x + y) % 17) - 8),
    saved: false,
  };
  stickers.push(sticker);
  render();
  const response = await fetch("/api/stickers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: sticker.id,
      emoji: sticker.emoji,
      createdAt: sticker.createdAt,
      x: sticker.x,
      y: sticker.y,
      rot: sticker.rot,
    }),
  });
  if (!response.ok) {
    stickers = stickers.filter((entry) => entry.id !== sticker.id);
    render();
    return;
  }
  sticker.saved = true;
}

async function saveStickerPosition(sticker) {
  if (!sticker.saved) return;
  await fetch(`/api/stickers/${encodeURIComponent(sticker.id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ x: sticker.x, y: sticker.y }),
  });
}

async function removeSticker(id) {
  const response = await fetch(`/api/stickers/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!response.ok) return;
  stickers = stickers.filter((sticker) => sticker.id !== id);
  render();
}

galleryClose.addEventListener("click", () => closeGallery());
stickerGallery.addEventListener("click", (event) => {
  if (event.target === stickerGallery) closeGallery();
});

renderTray();
load();
