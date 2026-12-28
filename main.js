const $ = (s, r = document) => r.querySelector(s);
const src = n => `images/${n}.webp`;
const alt = n => IMAGE_INFO[n]?.alt || "少玖的作品";
const itemOf = n => ITEMS.find(i => i.images.includes(n));
const priceText = i => i.prices.map(([k, v]) => `${v} ${k}`).join("／");
const img = (n, lazy = true) => {
  const i = IMAGE_INFO[n];
  return `<img src="${src(n)}" alt="${alt(n)}"${i ? ` width="${i.w}" height="${i.h}"` : ""}${lazy ? ' loading="lazy"' : ""}>`;
};
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 公告與跑馬燈：內容重複兩份才能無縫循環 */
const open = ITEMS.filter(i => i.open), closed = ITEMS.filter(i => !i.open);
const news = [
  open.length ? `開放排單中：${open.map(i => i.name).join("、")}` : "目前暫停排單",
  closed.length && open.length ? `未開放：${closed.map(i => i.name).join("、")}` : "",
  "委託前請先閱讀注意事項",
].filter(Boolean).map(t => `<span>${t}</span>`).join("");
const loop = (el, html, n = 4) => { const h = html.repeat(n); el.innerHTML = `<span style="margin:0">${h}</span><span style="margin:0" aria-hidden="true">${h}</span>`; };
loop($("#alertText"), news);
document.querySelectorAll("[data-repeat]").forEach(e => loop(e, e.dataset.repeat.replace("&", "&amp;"), 6));
loop($("#tags"), ITEMS.map(i => `<span>#${i.short}</span>`).join(""), 5);
$("#alertClose").onclick = () => $("#alert").remove();

const d = new Date(), p2 = n => String(n).padStart(2, "0");
$("#date").dateTime = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
$("#date").innerHTML = `<sup>${p2(d.getMonth() + 1)}</sup>${p2(d.getDate())}<small>${d.getFullYear()}<br>${["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][d.getDay()]}</small>`;

/* 選單 */
const burger = $("#burger"), menu = $("#menu");
const setMenu = v => { menu.hidden = !v; burger.setAttribute("aria-expanded", v); burger.setAttribute("aria-label", v ? "關閉選單" : "開啟選單"); };
burger.onclick = () => setMenu(menu.hidden);
menu.onclick = e => e.target.matches("a") && setMenu(false);
addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); burger.focus(); } });

/* 輪播：進度環跑完就換下一張 */
const car = $("#carousel"), pic = $(".slide-img", car), dots = $("#dots");
let cur = 0;
pic.innerHTML = HERO.map(([n, , pos]) => `<img src="${src(n)}" alt="${alt(n)}" style="object-position:${pos}">`).join("");
dots.innerHTML = HERO.map((_, i) => `<button aria-label="第 ${i + 1} 張"><svg class="p" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9"/></svg></button>`).join("") + `<button class="pause" aria-label="暫停輪播"></button>`;
const dotBtns = [...dots.querySelectorAll("button:not(.pause)")], pause = $(".pause", dots);
function go(i) {
  cur = (i + HERO.length) % HERO.length;
  const it = ITEMS.find(x => x.id === HERO[cur][1]);
  [...pic.children].forEach((el, k) => { el.style.opacity = k === cur ? 1 : 0; el.ariaHidden = k !== cur; });
  dotBtns.forEach((b, k) => { b.setAttribute("aria-current", k === cur); b.classList.remove("on"); });
  void dots.offsetWidth;
  dotBtns[cur].classList.add("on");
  $("#slide").href = `#item-${it.id}`;
  $(".slide-cap b", car).textContent = it.short;
  $(".slide-cap span", car).textContent = priceText(it);
}
dots.addEventListener("animationend", () => go(cur + 1));
dotBtns.forEach((b, i) => b.onclick = () => go(i));
$(".prev", car).onclick = () => go(cur - 1);
$(".next", car).onclick = () => go(cur + 1);
const canHover = matchMedia("(hover: hover)").matches;
let stopped = still;
const sync = () => { car.classList.toggle("stopped", stopped); car.classList.toggle("paused", stopped || (canHover && car.matches(":hover"))); pause.setAttribute("aria-label", stopped ? "播放輪播" : "暫停輪播"); };
pause.onclick = () => { stopped = !stopped; sync(); };
car.onmouseenter = car.onmouseleave = sync;
pause.hidden = still;
go(0); sync();

/* 觸控左右滑動切換 */
function swipe(el, prev, next) {
  let x = 0, y = 0;
  el.addEventListener("touchstart", e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  el.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) dx > 0 ? prev() : next();
  }, { passive: true });
}
swipe(car, () => go(cur - 1), () => go(cur + 1));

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
    <span class="item-side" aria-hidden="true">${i.images.length} 張範例</span>
    <button class="item-pic" data-item="${i.id}" aria-label="看${i.name}的範例"><img src="${src(i.images[0])}" alt="" loading="lazy" style="object-position:${i.focus}"></button>
    <div class="card">
      <span class="state"><svg><use href="#star"/></svg>${i.open ? "開放排單" : "未開放排單"}</span>
      <h3>${i.name}</h3>
      <p class="price">${i.prices.map(([k, v]) => `<span><b>${v}</b>${k}</span>`).join("")}</p>
      <p class="scope">繪製範圍：${i.scope}</p>
      <details><summary>品項注意事項</summary><ul>${i.notes.map(n => `<li>${n}</li>`).join("")}</ul></details>
    </div>
  </article>`).join("");

/* 流程 */
const FLOWS = {
  normal: ["草圖確認後才支付尾款。", [["私訊委託需求"], ["確認細節與報價"], ["支付 50% 訂金", "付款後確定排單"], ["草圖確認", "可免費修改 2 次"], ["支付尾款"], ["完稿確認"], ["信箱交檔"]]],
  surprise: ["可許願 3~5 種元素和動作，會視構圖採用。", [["私訊委託需求"], ["確認細節與報價"], ["支付全額", "付款後確定排單"], ["完稿確認"], ["信箱交檔"]]],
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
