// Cernux website: download links from the latest GitHub release, the visitor's system first,
// and the demo videos. No cookies, no tracking.
{
  const REPO = "cernux/cernux";
  const RELEASES = `https://github.com/${REPO}/releases`;

  // Which system is this? (Only to put its downloads first; nothing is stored or sent.)
  const ua = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || "";
  // (Phones and tablets: none; an iPad says it is a Mac, but Macs have no touch screen.)
  const mobile = /android|iphone|ipad/i.test(navigator.userAgent) || (/mac/i.test(ua) && navigator.maxTouchPoints > 1);
  const os = mobile ? null : /win/i.test(ua) ? "windows" : /mac/i.test(ua) ? "mac" : /linux|x11|cros/i.test(ua) ? "linux" : null;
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
      const when = new Date(rel.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
      document.getElementById("ver-hero").textContent = `: ${rel.tag_name}, ${when}`;
      document.getElementById("ver").textContent = rel.tag_name;
      for (const a of document.querySelectorAll("[data-asset]")) {
        const asset = (rel.assets || []).find((x) => x.name.endsWith(a.dataset.asset));
        a.href = asset ? asset.browser_download_url : rel.html_url;
      }
      // On a Mac the button stays on the downloads: the page cannot tell Apple silicon from Intel.
      if (os && os !== "mac") {
        const first = document.querySelector(`.os[data-os="${os}"] [data-asset]`);
        if (first) main.href = first.href;
      }
    })
    .catch(() => {
      for (const a of document.querySelectorAll("[data-asset]")) a.href = RELEASES;
    });

  // The short videos play by themselves (muted; they have no sound) while they are on screen,
  // unless the visitor paused them or asked for reduced motion. They always have controls.
  const clips = [...document.querySelectorAll("video.clip")];
  for (const v of clips) v.controls = true;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    const paused = new WeakSet(); // by the visitor
    const leaving = new WeakSet(); // off screen: paused here
    const io = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target: v } of entries) {
          if (isIntersecting) {
            if (!paused.has(v)) v.play().catch(() => {});
          } else if (!v.paused) {
            leaving.add(v);
            v.pause();
          }
        }
      },
      { threshold: 0.4 },
    );
    for (const v of clips) {
      v.addEventListener("play", () => paused.delete(v));
      v.addEventListener("pause", () => {
        if (!leaving.delete(v) && !document.hidden) paused.add(v);
      });
      io.observe(v);
    }
  }
}
