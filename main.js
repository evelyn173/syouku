const $ = (s, r = document) => r.querySelector(s);
const src = n => `images/${n}.webp`;
const alt = n => IMAGE_INFO[n]?.alt || "少玖的作品";
const itemOf = n => ITEMS.find(i => i.images.includes(n));
const img = (n, lazy = true) => {
  const i = IMAGE_INFO[n];
  return `<img src="${src(n)}" alt="${alt(n)}"${i ? ` width="${i.w}" height="${i.h}"` : ""}${lazy ? ' loading="lazy"' : ""}>`;
};
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 選單 */
const burger = $("#burger"), menu = $("#menu");
const setMenu = v => { menu.hidden = !v; burger.setAttribute("aria-expanded", v); burger.setAttribute("aria-label", v ? "關閉選單" : "開啟選單"); };
burger.onclick = () => setMenu(menu.hidden);
menu.onclick = e => e.target.matches("a") && setMenu(false);
addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); burger.focus(); } });

/* 翻頁書：每張圖橫跨左右兩頁。第 j 張紙的正面是前一張圖的右半，背面是第 j 張圖的左半 */
const book = $("#book"), leaves = $("#leaves"), last = HERO.length - 1;
const half = (k, side) => HERO[k] ? `<span class="face ${side}"><img src="${src(HERO[k][0])}" alt="" draggable="false" style="object-position:${HERO[k][1]}"></span>` : `<span class="face ${side}"></span>`;
leaves.innerHTML = HERO.concat([0]).map((_, j) => `<div class="leaf">${half(j - 1, "right")}${half(j, "left")}</div>`).join("");
const sheets = [...leaves.children];
let cur = Math.min(2, last), riffle = 0;
function lay() {
  sheets.forEach((el, j) => {
    const left = j <= cur, depth = left ? cur - j : j - cur - 1;
    el.classList.toggle("flipped", left);
    el.style.setProperty("--d", depth);
    el.style.removeProperty("--a");
  });
}
function go(i) {
  clearTimeout(riffle);
  const to = (i + HERO.length) % HERO.length;
  const step = () => {
    cur += Math.sign(to - cur); lay();
    if (cur !== to) riffle = setTimeout(step, 110);
    else $("#bookStatus").textContent = `第 ${cur + 1} 頁，共 ${HERO.length} 頁：${alt(HERO[cur][0])}`;
  };
  if (to !== cur) step();
}
lay();
$(".turn-prev").onclick = () => go(cur - 1);
$(".turn-next").onclick = () => go(cur + 1);
book.onkeydown = e => { if (e.key === "ArrowLeft") go(cur - 1); if (e.key === "ArrowRight") go(cur + 1); };

/* 拖曳時書頁跟著手指轉，放開後翻過去或彈回來 */
const REST = 10;
let drag = null, dragged = false;
book.onpointerdown = e => { dragged = false; if (e.button === 0) drag = { x: e.clientX, id: e.pointerId, p: 0 }; };
book.onpointermove = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (!dragged) { if (Math.abs(dx) < 8) return; dragged = true; clearTimeout(riffle); book.setPointerCapture(e.pointerId); }
  const next = dx < 0, sheet = sheets[next ? cur + 1 : cur];
  if (drag.sheet && drag.sheet !== sheet) { drag.sheet.classList.remove("held"); drag.sheet.style.removeProperty("--a"); }
  const can = next ? cur < last : cur > 0;
  drag.p = Math.min(Math.abs(dx) / (book.clientWidth * .6), 1) * (can ? 1 : .12);
  drag.next = next; drag.sheet = sheet;
  const turned = REST + drag.p * (180 - REST * 2);
  sheet.classList.add("held");
  sheet.style.setProperty("--a", `${next ? -turned : turned - 180}deg`);
};
book.onpointerup = book.onpointercancel = e => {
  if (!drag) return;
  const { sheet, p, next } = drag; drag = null;
  if (!sheet) return;
  sheet.classList.remove("held");
  void sheet.offsetWidth;
  p > .22 && e.type === "pointerup" ? go(cur + (next ? 1 : -1)) : lay();
};
book.addEventListener("click", e => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
/* 進站時自動翻一頁，讓人知道這本書可以翻 */
if (!still) riffle = setTimeout(() => { if (!drag) go(cur + 1); }, 1100);

/* 觸控左右滑動切換 */
function swipe(el, prev, next) {
  let x = 0, y = 0;
  el.addEventListener("touchstart", e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  el.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) dx > 0 ? prev() : next();
  }, { passive: true });
}

/* 捲動一段距離後才出現回頂按鈕 */
const topBtn = $(".pagetop"), topState = () => topBtn.classList.toggle("off", scrollY < 500);
addEventListener("scroll", topState, { passive: true }); topState();

/* 作品集 */
const all = [...FEATURED, ...ITEMS.flatMap(i => i.images).filter(n => !FEATURED.includes(n))];
let filter = "all", expanded = false, shown = [];
$("#filters").innerHTML = [["all", "全部"], ...ITEMS.map(i => [i.id, i.short])].map(([id, t]) => `<button data-id="${id}" aria-pressed="${id === "all"}">${t}</button>`).join("");
function draw() {
  shown = filter === "all" ? (expanded ? all : FEATURED) : ITEMS.find(i => i.id === filter).images;
  $("#gallery").innerHTML = shown.map((n, i) => `<button data-i="${i}" aria-label="放大：${alt(n)}">${img(n)}</button>`).join("");
  $("#more").hidden = filter !== "all" || expanded;
}
$("#more").textContent = `看全部 ${all.length} 張作品`;
$("#more").onclick = () => { expanded = true; draw(); };
$("#filters").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  filter = b.dataset.id;
  document.querySelectorAll("#filters button").forEach(x => x.setAttribute("aria-pressed", x === b));
  draw();
};
draw();

/* 品項 */
$("#items").innerHTML = ITEMS.map(i => `
  <article class="item ${i.open ? "" : "closed"}" id="item-${i.id}">
    <button class="item-pic" data-item="${i.id}" aria-label="看${i.name}的範例"><img src="${src(i.images[0])}" alt="" loading="lazy" style="object-position:${i.focus}"></button>
    <div class="card">
      <span class="state"><svg><use href="#star"/></svg>${i.open ? "開放排單" : "未開放排單"}</span>
      <h3>${i.name}</h3>
      <p class="price">${i.prices.map(([k, v]) => `<span><b>${v}</b>${k}</span>`).join("")}</p>
      <p class="scope">繪製範圍：${i.scope}</p>
      <details><summary>品項注意事項</summary><ul>${i.notes.map(n => `<li>${n}</li>`).join("")}</ul></details>
    </div>
  </article>`).join("") + (ITEMS.length % 2 ? '<div class="item-blank" aria-hidden="true"></div>' : "");

/* 流程 */
const FLOWS = {
  normal: ["草圖確認後才支付尾款", [["私訊委託需求"], ["確認細節與報價"], ["支付 50% 訂金", "付款後確定排單"], ["草圖確認", "可免費修改 2 次"], ["支付尾款"], ["完稿確認"], ["信箱交檔"]]],
  surprise: ["可許願 3~5 種元素和動作，會視構圖採用", [["私訊委託需求"], ["確認細節與報價"], ["支付全額", "付款後確定排單"], ["完稿確認"], ["信箱交檔"]]],
};
function flow(k) {
  $("#flowHint").textContent = FLOWS[k][0];
  $("#steps").innerHTML = FLOWS[k][1].map(([t, s]) => `<li>${t}${s ? `<small>${s}</small>` : ""}</li>`).join("");
  document.querySelectorAll("[data-flow]").forEach(b => b.setAttribute("aria-pressed", b.dataset.flow === k));
}
document.querySelectorAll("[data-flow]").forEach(b => b.onclick = () => flow(b.dataset.flow));
flow("normal");
$("#form").href = FORM_URL;

/* 放大檢視 */
const box = $("#box"); let list = [], at = 0;
function view(i) {
  at = (i + list.length) % list.length;
  const n = list[at], el = $("img", box);
  el.src = src(n); el.alt = alt(n);
  $("p", box).textContent = `${itemOf(n)?.name || ""}　${at + 1}／${list.length}`;
  box.querySelectorAll(".prev,.next").forEach(b => b.hidden = list.length < 2);
}
const openBox = (l, i) => { list = l; view(i); box.showModal(); };
$("#gallery").onclick = e => { const b = e.target.closest("button"); if (b) openBox(shown, +b.dataset.i); };
$("#items").onclick = e => { const b = e.target.closest(".item-pic"); if (b) openBox(ITEMS.find(i => i.id === b.dataset.item).images, 0); };
$(".prev", box).onclick = () => view(at - 1);
$(".next", box).onclick = () => view(at + 1);
$(".close", box).onclick = () => box.close();
box.onclick = e => e.target === box && box.close();
box.onkeydown = e => { if (e.key === "ArrowLeft") view(at - 1); if (e.key === "ArrowRight") view(at + 1); };
swipe(box, () => list.length > 1 && view(at - 1), () => list.length > 1 && view(at + 1));
