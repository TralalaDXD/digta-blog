(() => {
  const root = document.documentElement, $ = (s) => document.querySelector(s);
  const ico = {
    sun: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
  };
  const tb = $("#theme");
  const paint = () => { tb.innerHTML = root.getAttribute("data-theme") === "dark" ? ico.sun : ico.moon; };
  paint();
  tb.addEventListener("click", () => {
    const t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", t);
    try { localStorage.setItem("digta-theme", t); } catch (e) {}
    paint();
  });
  $("#burger").addEventListener("click", (e) => {
    e.currentTarget.setAttribute("aria-expanded", $("#menu").classList.toggle("open"));
  });

  /* beranda: cari, filter topik, halaman */
  const list = $("#list");
  if (!list) return;
  const items = [...list.querySelectorAll(".item")], per = +list.dataset.per || 6;
  let topic = new URLSearchParams(location.search).get("topik") || "Semua", q = "", page = 1;
  if (![...document.querySelectorAll("#topics button")].some((b) => b.dataset.t === topic)) topic = "Semua";

  function render() {
    const def = topic === "Semua" && !q;   // tampilan awal: artikel terbaru sudah ada di kartu besar
    const hit = items.filter((it) =>
      !(def && it.dataset.latest) &&
      (topic === "Semua" || it.dataset.topics.split("|").includes(topic)) &&
      (!q || it.dataset.q.includes(q)));
    const pages = Math.max(1, Math.ceil(hit.length / per));
    page = Math.min(page, pages);
    items.forEach((it) => (it.hidden = true));
    hit.slice((page - 1) * per, page * per).forEach((it) => (it.hidden = false));
    $("#count").textContent = hit.length + (def ? " artikel lainnya" : " artikel");
    $("#empty").hidden = hit.length > 0;
    document.querySelectorAll("#topics button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.t === topic));
    const pg = $("#pager"); pg.hidden = pages < 2;
    let h = `<button type="button" data-p="${page - 1}" ${page === 1 ? "disabled" : ""} aria-label="Halaman sebelumnya">‹</button>`;
    for (let i = 1; i <= pages; i++) h += `<button type="button" data-p="${i}" ${i === page ? 'aria-current="page"' : ""}>${i}</button>`;
    pg.innerHTML = h + `<button type="button" data-p="${page + 1}" ${page === pages ? "disabled" : ""} aria-label="Halaman berikutnya">›</button>`;
  }
  $("#topics").addEventListener("click", (e) => { const b = e.target.closest("button[data-t]"); if (b) { topic = b.dataset.t; page = 1; render(); } });
  $("#pager").addEventListener("click", (e) => { const b = e.target.closest("button[data-p]"); if (b && !b.disabled) { page = +b.dataset.p; render(); $("#artikel").scrollIntoView({ behavior: "smooth" }); } });
  const search = () => { q = $("#q").value.trim().toLowerCase(); page = 1; render(); };
  $("#q").addEventListener("input", search); $("#go").addEventListener("click", search);
  render();
})();
