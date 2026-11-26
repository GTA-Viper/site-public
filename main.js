const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const NS = "http://www.w3.org/2000/svg";

const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rng = seeded(1337);

function buildStars() {
  const host = $("#stars");
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 90; i++) {
    const s = document.createElement("span");
    s.className = "star";
    const size = rng() < 0.15 ? 3 : rng() < 0.5 ? 2 : 1;
    s.style.cssText = `left:${rng() * 100}%;top:${Math.pow(rng(), 1.4) * 100}%;width:${size}px;height:${size}px;--t:${2 + rng() * 4}s;--dl:${-rng() * 5}s`;
    frag.appendChild(s);
  }
  host.appendChild(frag);
}

function buildSkyline() {
  const svg = $("#skyline");
  const W = 1600, H = 220;
  const rect = (g, x, y, w, h, cls) => {
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("x", x); r.setAttribute("y", y);
    r.setAttribute("width", w); r.setAttribute("height", h);
    if (cls) r.setAttribute("class", cls);
    g.appendChild(r);
  };
  const layer = (cls, minH, maxH, minW, maxW, windows) => {
    let x = 0;
    while (x < W) {
      const w = minW + rng() * (maxW - minW);
      const centerBoost = 1 - Math.abs(x / W - 0.5) * 0.9;
      const h = (minH + rng() * (maxH - minH)) * (0.55 + centerBoost * 0.6);
      const g = document.createElementNS(NS, "g");
      rect(g, x, H - h, w, h, cls);
      if (rng() < 0.35) {
        const cw = w * (0.3 + rng() * 0.4);
        rect(g, x + (w - cw) / 2, H - h - 12, cw, 12, cls);
        if (rng() < 0.5) rect(g, x + w / 2 - 1, H - h - 40, 2, 28, cls);
      }
      if (windows) {
        for (let wy = H - h + 10; wy < H - 6; wy += 9) {
          for (let wx = x + 4; wx < x + w - 5; wx += 7) {
            if (rng() < 0.16) {
              const roll = rng();
              rect(g, wx, wy, 3, 4, roll < 0.12 ? "win win--pink" : roll < 0.2 ? "win win--cyan" : "win");
            }
          }
        }
      }
      svg.appendChild(g);
      x += w + (rng() < 0.25 ? rng() * 30 : 0);
    }
  };
  layer("back", 60, 170, 30, 80, false);
  layer("", 30, 130, 24, 70, true);
}

function buildPalms() {
  const f = n => n.toFixed(1);
  const quad = (p0, c, p1, t) => [
    (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]
  ];
  const quadD = (p0, c, p1, t) => [
    2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]),
    2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1])
  ];
  const palm = (svg, seed) => {
    const r = seeded(seed);
    const base = [190, 700];
    const crown = [250 + r() * 20, 150 + r() * 20];
    const ctrl = [170 + r() * 30, 380];
    const steps = 40;
    const left = [], right = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = quad(base, ctrl, crown, t);
      const tg = quadD(base, ctrl, crown, t);
      const len = Math.hypot(...tg);
      const nx = -tg[1] / len, ny = tg[0] / len;
      const w = 15 - t * 8 + (i % 3 === 0 ? 1.6 : 0);
      left.push([p[0] + nx * w, p[1] + ny * w]);
      right.push([p[0] - nx * w, p[1] - ny * w]);
    }
    let d = "M" + left.map(p => f(p[0]) + " " + f(p[1])).join("L") + "L" + right.reverse().map(p => f(p[0]) + " " + f(p[1])).join("L") + "Z";
    [-170, -150, -128, -100, -72, -48, -24, -6, 14, 196, 176].forEach(deg => {
      const a = (deg + (r() - 0.5) * 12) * Math.PI / 180;
      const L = 150 + r() * 80;
      const tip = [crown[0] + Math.cos(a) * L, crown[1] + Math.sin(a) * L * 0.6 + L * 0.55];
      const c = [crown[0] + Math.cos(a) * L * 0.6, crown[1] + Math.sin(a) * L * 0.6 - 30];
      const spine = [];
      for (let i = 0; i <= 24; i++) spine.push(quad(crown, c, tip, i / 24));
      d += "M" + spine.map(p => f(p[0]) + " " + f(p[1] - 2)).join("L") + "L" + spine.reverse().map(p => f(p[0]) + " " + f(p[1] + 2)).join("L") + "Z";
      for (let t = 0.08; t < 0.98; t += 0.032) {
        const p = quad(crown, c, tip, t);
        const tg = quadD(crown, c, tip, t);
        const len = Math.hypot(...tg);
        const ux = tg[0] / len, uy = tg[1] / len;
        const ll = (58 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 10) * (0.85 + r() * 0.3);
        [1, -1].forEach(side => {
          let lx = ux * 0.55 - uy * side;
          let ly = uy * 0.55 + ux * side + 0.9;
          const ln = Math.hypot(lx, ly);
          lx /= ln; ly /= ln;
          const ex = p[0] + lx * ll, ey = p[1] + ly * ll;
          const mx = p[0] + lx * ll * 0.5 + ux * 4, my = p[1] + ly * ll * 0.5 + uy * 4 - 3;
          d += `M${f(p[0] - ux * 2.5)} ${f(p[1] - uy * 2.5)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}Q${f(mx - ux * 3)} ${f(my - uy * 3 + 3)} ${f(p[0] + ux * 2.5)} ${f(p[1] + uy * 2.5)}Z`;
        });
      }
    });
    for (let i = 0; i < 5; i++) {
      const cx = crown[0] - 8 + r() * 18, cy = crown[1] + 6 + r() * 14, rr = 6 + r() * 4;
      d += `M${f(cx - rr)} ${f(cy)}a${f(rr)} ${f(rr)} 0 1 0 ${f(rr * 2)} 0a${f(rr)} ${f(rr)} 0 1 0 ${f(-rr * 2)} 0Z`;
    }
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  };
  $$(".palm").forEach((svg, i) => palm(svg, 4242 + i * 977));
}

function buildTraffic() {
  const host = $("#traffic");
  for (let i = 0; i < 14; i++) {
    const c = document.createElement("i");
    if (i % 2) c.className = "r";
    c.style.setProperty("--s", `${7 + rng() * 9}s`);
    c.style.setProperty("--dl", `${-rng() * 16}s`);
    host.appendChild(c);
  }
}

function neonLetters() {
  const el = $("#logo-neon");
  const text = el.textContent;
  el.textContent = "";
  const sr = document.createElement("span");
  sr.className = "sr-only";
  sr.textContent = text;
  el.appendChild(sr);
  [...text].forEach((ch, i) => {
    const s = document.createElement("span");
    s.className = "ch";
    s.setAttribute("aria-hidden", "true");
    s.textContent = ch;
    s.style.setProperty("--on", `${0.5 + i * 0.16 + rng() * 0.2}s`);
    el.appendChild(s);
  });
}

function buildBarcode() {
  const r = seeded(77);
  $$(".barcode").forEach(el => {
    const stops = [];
    let x = 0;
    while (x < 100) {
      const bar = 0.4 + r() * 1.6;
      const gap = 0.4 + r() * 1.4;
      stops.push(`#1a0630 ${x.toFixed(2)}% ${(x + bar).toFixed(2)}%`, `transparent ${(x + bar).toFixed(2)}% ${(x + bar + gap).toFixed(2)}%`);
      x += bar + gap;
    }
    el.style.background = `linear-gradient(90deg, ${stops.join(",")})`;
  });
}

const pad = (n, l = 2) => String(n).padStart(l, "0");

function startCountdown() {
  const el = $("#countdown");
  const target = new Date(el.dataset.launch).getTime();
  const nums = Object.fromEntries($$(".cd__num", el).map(n => [n.dataset.unit, n]));
  const mini = $("#mini-cd");
  const days = $$("[data-cd-days]");
  const d = new Date(target);
  const dateEl = $("#launch-date");
  dateEl.dateTime = d.toISOString();
  dateEl.textContent = d.toLocaleString("pl-PL", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  $$("[data-launch-short]").forEach(n => { n.textContent = d.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" }); });

  const set = (node, val) => {
    const cur = node.dataset.v || "";
    if (cur === val) return;
    node.dataset.v = val;
    if (cur.length !== val.length) {
      node.textContent = "";
      [...val].forEach(c => {
        const s = document.createElement("span");
        s.className = "dg";
        s.textContent = c;
        node.appendChild(s);
      });
      return;
    }
    [...val].forEach((c, i) => {
      const dg = node.children[i];
      if (dg.textContent === c) return;
      dg.textContent = c;
      if (reduced) return;
      dg.classList.remove("tick");
      void dg.offsetWidth;
      dg.classList.add("tick");
    });
  };

  const tick = () => {
    const now = Date.now();
    let diff = Math.max(0, target - now);
    const dd = Math.floor(diff / 864e5); diff -= dd * 864e5;
    const hh = Math.floor(diff / 36e5); diff -= hh * 36e5;
    const mm = Math.floor(diff / 6e4); diff -= mm * 6e4;
    const ss = Math.floor(diff / 1e3);
    set(nums.d, pad(dd, dd > 99 ? 3 : 2));
    set(nums.h, pad(hh));
    set(nums.m, pad(mm));
    set(nums.s, pad(ss));
    days.forEach(n => { n.textContent = dd; });
    mini.textContent = target <= now ? "Miasto otwarte" : `${dd}d ${pad(hh)}h ${pad(mm)}m ${pad(ss)}s`;
  };
  tick();
  setInterval(tick, 1000);
}

function ribbons() {
  $$(".ribbon__track").forEach(t => {
    const items = t.dataset.text.split("✦").map(s => s.trim()).filter(Boolean);
    const html = items.map(s => `<span>${s}</span><b aria-hidden="true"></b>`).join("");
    t.innerHTML = html.repeat(6);
  });
}

function reveals() {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal").forEach(el => {
    const siblings = [...el.parentElement.children].filter(c => c.classList.contains("reveal"));
    el.style.setProperty("--rd", `${Math.min(siblings.indexOf(el), 6) * 0.07}s`);
    io.observe(el);
  });
}

function parallax() {
  if (reduced) return;
  const layers = $$("[data-depth]");
  const hero = $("#hero");
  let mx = 0, my = 0, cx = 0, cy = 0, sy = scrollY;
  if (finePointer) {
    addEventListener("pointermove", e => {
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
    }, { passive: true });
  }
  addEventListener("scroll", () => { sy = scrollY; }, { passive: true });
  const flipped = l => l.classList.contains("palm--left2") || l.classList.contains("palm--right");
  const loop = () => {
    cx += (mx - cx) * 0.06;
    cy += (my - cy) * 0.06;
    if (sy < hero.offsetHeight * 1.2) {
      layers.forEach(l => {
        const d = +l.dataset.depth;
        l.style.transform = `translate3d(${(-cx * d * 400).toFixed(2)}px, ${(-cy * d * 120 + sy * d * 2.2).toFixed(2)}px, 0)${flipped(l) ? " scaleX(-1)" : ""}`;
      });
    }
    requestAnimationFrame(loop);
  };
  loop();
}

function rolePreview() {
  if (!finePointer) return;
  const box = $("#role-preview");
  const art = $(".rp-art", box);
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, on = false;
  addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  $$(".role").forEach(role => {
    role.addEventListener("pointerenter", e => {
      art.className = `rp-art rp-art--${role.dataset.art}`;
      if (!on) { x = e.clientX; y = e.clientY; }
      on = true;
      box.classList.add("is-on");
    });
  });
  $("#roles").addEventListener("pointerleave", () => { on = false; box.classList.remove("is-on"); });
  const list = $("#roles");
  const loop = () => {
    x += (tx - x) * 0.14;
    y += (ty - y) * 0.14;
    if (on || box.classList.contains("is-on")) {
      const r = list.getBoundingClientRect();
      const w = box.offsetWidth, h = box.offsetHeight;
      const px = Math.min(r.width - w, Math.max(0, x - r.left + 36));
      box.style.transform = `translate3d(${px.toFixed(1)}px, ${(y - r.top - h / 2).toFixed(1)}px, 0)`;
    }
    requestAnimationFrame(loop);
  };
  loop();
}

function nav() {
  const n = $("#nav");
  const on = () => n.classList.toggle("is-scrolled", scrollY > 40);
  on();
  addEventListener("scroll", on, { passive: true });
  const links = $$(".nav__links a");
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === `#${e.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach(a => { const t = $(a.getAttribute("href")); if (t) io.observe(t); });
}

buildStars();
buildSkyline();
buildPalms();
buildTraffic();
neonLetters();
buildBarcode();
ribbons();
startCountdown();
reveals();
parallax();
rolePreview();
nav();
$("#year").textContent = new Date().getFullYear();
