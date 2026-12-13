// Cernux website: download links from the latest GitHub release, the visitor's system first,
// the "where they meet" lines, and the demo video. No cookies, no tracking.
{
  const REPO = "cernux/cernux";
  const RELEASES = `https://github.com/${REPO}/releases`;

  // Which system is this? (Only to put its downloads first; nothing is stored or sent.)
  const ua = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || "";
  const os = /win/i.test(ua) ? "windows" : /mac|iphone|ipad/i.test(ua) ? "mac" : /linux|x11|cros/i.test(ua) ? "linux" : null;
  const NAMES = { windows: "Windows", mac: "macOS", linux: "Linux" };
  const main = document.getElementById("dl-main");
  if (os) {
    const card = document.querySelector(`.os[data-os="${os}"]`);
    if (card) {
      card.classList.add("mine");
      card.querySelector("h3 small").hidden = false;
      card.parentElement.prepend(card);
    }
    main.textContent = `Download for ${NAMES[os]}`;
  }

  // Latest published release (pre-releases included while Cernux is in alpha).
  fetch(`https://api.github.com/repos/${REPO}/releases?per_page=10`, { headers: { Accept: "application/vnd.github+json" } })
    .then((r) => (r.ok ? r.json() : []))
    .then((list) => {
      const rel = Array.isArray(list) ? list.find((x) => !x.draft) : null;
      if (!rel) return;
      for (const id of ["ver", "ver-hero"]) {
        const el = document.getElementById(id);
        if (el) el.textContent = rel.tag_name;
      }
      for (const a of document.querySelectorAll("[data-asset]")) {
        const asset = (rel.assets || []).find((x) => x.name.endsWith(a.dataset.asset));
        a.href = asset ? asset.browser_download_url : rel.html_url;
      }
      if (os) {
        const first = document.querySelector(`.os[data-os="${os}"] [data-asset]`);
        if (first) main.href = first.href;
      }
    })
    .catch(() => {
      for (const a of document.querySelectorAll("[data-asset]")) a.href = RELEASES;
    });

  // Where they meet: every source branches into one beam that enters the head, like an antler.
  const meet = document.getElementById("meet");
  const svg = document.getElementById("links");
  const draw = () => {
    if (!meet || !svg || getComputedStyle(svg).display === "none") return;
    const box = meet.getBoundingClientRect();
    const mark = meet.querySelector(".head svg.mark").getBoundingClientRect();
    const col = meet.querySelector(".head").getBoundingClientRect();
    const faceY = mark.top - box.top + mark.height * 0.6;
    const out = [];
    const side = (sel, colour, dir) => {
      const items = [...meet.querySelectorAll(`${sel} li:not(.side-h)`)];
      // The beam runs just inside the middle column; the branch enters the face from the side.
      const beamX = dir > 0 ? col.left - box.left + 14 : col.right - box.left - 14;
      const faceX = dir > 0 ? mark.left - box.left + mark.width * 0.3 : mark.right - box.left - mark.width * 0.3;
      const ys = [];
      for (const li of items) {
        const r = li.getBoundingClientRect();
        const x = dir > 0 ? r.right - box.left : r.left - box.left;
        const y = r.top - box.top + r.height / 2;
        ys.push(y);
        out.push(`<path d="M${x} ${y} H${beamX - dir * 10} Q${beamX} ${y} ${beamX} ${y + (faceY > y ? 10 : -10)}" /><circle cx="${x}" cy="${y}" r="4.5" fill="${colour}" stroke="none"/>`);
      }
      const top = Math.min(...ys, faceY), bottom = Math.max(...ys, faceY);
      out.push(`<path d="M${beamX} ${top + 10} V${bottom - 10}" /><path d="M${beamX} ${faceY} H${faceX}" /><circle cx="${faceX}" cy="${faceY}" r="5" fill="${colour}" stroke="none"/>`);
      return `<g fill="none" stroke="${colour}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${out.splice(0).join("")}</g>`;
    };
    const g = side(".hosts", "#97D8A7", 1) + side(".creds", "#DCC18D", -1);
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = g;
  };
  const ro = new ResizeObserver(draw);
  if (meet) ro.observe(meet);
  window.addEventListener("load", draw);

  // The short videos play by themselves (muted; they have no sound) while they are on screen,
  // unless the visitor asked for reduced motion: then they get the usual controls instead.
  const clips = [...document.querySelectorAll("video.clip")];
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    for (const v of clips) v.controls = true;
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.play().catch(() => {});
          else e.target.pause();
        }
      },
      { threshold: 0.4 },
    );
    for (const v of clips) io.observe(v);
  }
}
