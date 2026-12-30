/* =========================================================
   ENVOI DES DEMANDES DE DEVIS
   ---------------------------------------------------------
   Les demandes partent par FormSubmit (formsubmit.co, gratuit,
   sans compte) et arrivent par email à DEVIS_EMAIL.

   ⚠️ Activation unique : à la toute première demande envoyée
   depuis le site en ligne, FormSubmit envoie un email
   « Confirm your email » à cette adresse. Clique sur le lien :
   ensuite, chaque devis arrive directement dans ta boîte.
   ========================================================= */
const DEVIS_EMAIL = "cyril.morin.sax@gmail.com";
const ENDPOINT = `https://formsubmit.co/ajax/${DEVIS_EMAIL}`;

document.documentElement.classList.add("js");

/* ---------- Navigation ---------- */
const nav = document.getElementById("nav");
const burger = document.getElementById("burger");

const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

const closeMenu = () => {
  nav.classList.remove("is-menu");
  burger.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
};
burger.addEventListener("click", () => {
  const open = nav.classList.toggle("is-menu");
  burger.setAttribute("aria-expanded", open);
  document.body.style.overflow = open ? "hidden" : "";
});
document.querySelectorAll("#navLinks a").forEach((a) => a.addEventListener("click", closeMenu));

/* ---------- Accordéon des prestations ---------- */
document.querySelectorAll(".service__head").forEach((head) => {
  head.addEventListener("click", () => {
    const item = head.closest(".service");
    const wasOpen = item.classList.contains("is-open");
    document.querySelectorAll(".service").forEach((s) => {
      s.classList.remove("is-open");
      s.querySelector(".service__head").setAttribute("aria-expanded", "false");
    });
    if (!wasOpen) {
      item.classList.add("is-open");
      head.setAttribute("aria-expanded", "true");
    }
  });
});

/* ---------- Apparition au défilement ---------- */
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("is-visible");
        io.unobserve(e.target);
      }
    }),
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 80}ms`;
  io.observe(el);
});

/* ---------- Lightbox galerie ---------- */
const lightbox = document.getElementById("lightbox");
const lbImg = lightbox.querySelector("img");
document.getElementById("bento").addEventListener("click", (e) => {
  const img = e.target.closest(".masonry__item")?.querySelector("img");
  if (!img) return;
  lbImg.src = img.src;
  lbImg.alt = img.alt;
  lightbox.classList.add("is-open");
  lightbox.setAttribute("aria-hidden", "false");
});
const closeLb = () => {
  lightbox.classList.remove("is-open");
  lightbox.setAttribute("aria-hidden", "true");
};
lightbox.addEventListener("click", (e) => { if (e.target !== lbImg) closeLb(); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  closeLb();
  closeMenu();
});

/* ---------- Formulaire de devis ---------- */
const form = document.getElementById("contactForm");
const statusEl = document.getElementById("formStatus");
const submitBtn = document.getElementById("submitBtn");
const success = document.getElementById("formSuccess");

form.date.min = new Date().toISOString().split("T")[0]; // pas de date passée

const setStatus = (html, type) => {
  statusEl.innerHTML = html;
  statusEl.className = "form__status " + (type || "");
};

const validate = () => {
  let ok = true;
  form.querySelectorAll("[required]").forEach((field) => {
    const bad = !field.checkValidity();
    field.classList.toggle("is-invalid", bad);
    if (bad) ok = false;
  });
  return ok;
};
form.addEventListener("input", (e) => {
  e.target.classList.remove("is-invalid");
  if (statusEl.classList.contains("err")) setStatus("");
});

const checked = (name) =>
  [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((i) => i.value).join(", ") || "—";

const frDate = (iso) => (iso ? iso.split("-").reverse().join("/") : "—");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (form._honey.value) return; // robot
  if (!validate()) {
    setStatus(I18N.t("js.required"), "err");
    form.querySelector(".is-invalid")?.focus();
    return;
  }

  const v = (n) => form[n].value.trim() || "—";

  // Email reçu par Cyril : toujours en français, quelle que soit la langue du visiteur
  const payload = {
    _subject: `Demande de devis — ${v("type")} — ${frDate(form.date.value)} — ${v("nom")}`,
    _replyto: form.email.value.trim(),
    _template: "table",
    _captcha: "false",
    "Nom": v("nom"),
    "Email": v("email"),
    "Téléphone": v("telephone"),
    "Type d'événement": v("type"),
    "Date": frDate(form.date.value),
    "Heure de début": v("heure"),
    "Lieu": v("lieu"),
    "Nombre d'invités": v("invites"),
    "Cadre": v("cadre"),
    "Formule": checked("formule"),
    "Moments à animer": checked("moments"),
    "Ambiance souhaitée": checked("ambiance"),
    "Durée souhaitée": v("duree"),
    "Budget": v("budget"),
    "Détails de l'événement": v("details"),
    "Langue du visiteur": I18N.lang === "en" ? "Anglais" : "Français",
  };

  const label = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.textContent = I18N.t("js.sending");
  setStatus("");

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || String(json.success) !== "true") throw new Error(json.message || res.status);

    form.reset();
    form.hidden = true;
    success.hidden = false;
    success.focus();
  } catch (err) {
    console.warn("Envoi du devis impossible :", err);
    setStatus(
      `${I18N.t("js.error")} <a href="mailto:${DEVIS_EMAIL}">${DEVIS_EMAIL}</a>`,
      "err"
    );
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = label;
  }
});

document.getElementById("newRequest").addEventListener("click", () => {
  success.hidden = true;
  form.hidden = false;
  form.querySelector("input:not(.hp)").focus();
});

/* ---------- Divers ---------- */
document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- Saxophone qui descend au fil du défilement ----------
   Une pose par section (x, y en fraction de l'écran, rotation, taille, opacité).
   Le saxophone glisse d'une pose à l'autre selon le scroll, puis se pose à côté du formulaire. */
(() => {
  const sax = document.getElementById("sax");
  const dock = document.getElementById("saxDock");
  const bar = document.querySelector(".progress i");
  if (!sax || !dock) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const poses = [
    { sel: ".hero",     x: 0.5,  y: 0.53, r: -6,  s: 0.9,  o: 1,    first: true },
    { sel: ".about",    x: 0.5,  y: 0.6,  r: 10,  s: 0.8,  o: 0 },
    { sel: ".services", x: 0.93, y: 0.5,  r: -12, s: 0.85, o: 0 },
    { sel: ".gallery",  x: 0.07, y: 0.5,  r: 12,  s: 0.85, o: 0 },
  ].map((p) => ({ ...p, el: document.querySelector(p.sel) })).filter((p) => p.el);

  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const t0 = performance.now();
  let ticking = false;

  function frame() {
    ticking = false;
    const vw = window.innerWidth, vh = window.innerHeight, sy = window.scrollY;
    const small = vw < 720;
    const k = small ? 0.5 : 1; // plus petit sur mobile

    // Positions de défilement où chaque pose est atteinte
    const stops = poses.map((p, i) => {
      const r = p.el.getBoundingClientRect();
      return { ...p, at: p.first ? 0 : r.top + sy + r.height / 2 - vh / 2 };
    });
    if (small) stops[0] = { ...stops[0], y: 0.33 }; // sur mobile, il reste au-dessus du nom
    const dr = dock.getBoundingClientRect();
    const dockAt = dr.top + sy + dr.height / 2 - vh / 2;
    const dockPose = { x: (dr.left + dr.width / 2) / vw, y: (dr.top + dr.height / 2) / vh, r: 0, s: dr.height / vh * 1.02, o: 1 };

    let pose;
    if (reduced) {
      pose = { ...stops[0], o: clamp(1 - sy / (vh * 0.6)) };
    } else if (sy >= dockAt) {
      pose = dockPose;
    } else {
      // Dernière pose de section avant le dock
      let i = 0;
      while (i < stops.length - 1 && sy >= stops[i + 1].at) i++;
      const a = stops[i];
      const b = i < stops.length - 1 ? stops[i + 1] : { ...dockPose, at: dockAt };
      const next = i < stops.length - 1 && stops[i + 1].at < dockAt ? stops[i + 1] : { ...dockPose, at: dockAt };
      const t = ease(clamp((sy - a.at) / Math.max(1, next.at - a.at)));
      pose = { x: lerp(a.x, next.x, t), y: lerp(a.y, next.y, t), r: lerp(a.r, next.r, t), s: lerp(a.s, next.s, t), o: lerp(a.o, next.o, t) };
    }

    // Le saxophone s'efface pendant que la photo d'accueil apparaît (tout se joue dans les premiers écrans)
    const fade = clamp(sy / (vh * 0.7));
    if (!reduced && sy < stops[1].at) pose.o = 1 - ease(fade);
    const hero = document.querySelector(".hero");
    if (hero) hero.style.setProperty("--reveal", String(reduced ? 0 : ease(clamp((sy - vh * 0.05) / (vh * 0.65)))));

    // Arrivée du saxophone au chargement : il descend du haut de l'écran
    const intro = reduced ? 1 : clamp((performance.now() - t0) / 1500);
    const drop = (1 - ease(intro)) * vh * 0.5;
    const sizeK = pose === dockPose ? 1 : k;

    sax.style.opacity = String(clamp(pose.o * clamp(intro * 2)));
    sax.style.transform =
      `translate3d(${pose.x * vw}px, ${pose.y * vh - drop}px, 0) translate(-50%, -50%) rotate(${pose.r}deg) scale(${pose.s * sizeK})`;

    if (bar) bar.style.transform = `scaleY(${clamp(sy / Math.max(1, document.documentElement.scrollHeight - vh))})`;
    document.querySelectorAll(".hero__tag").forEach((t) => (t.style.opacity = String(clamp(1 - sy / (vh * 0.35)) * clamp((intro - 0.6) * 2.5))));

    if (intro < 1) request();
  }
  function request() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  window.addEventListener("load", request);
  request();
})();

/* ---------- Logos des marques ----------
   Dépose le logo dans images/logos/ (nom-du-fichier.svg ou .png, voir index.html).
   Sans fichier, le nom de la marque s'affiche en texte. */
(() => {
  const track = document.querySelector(".logos__track");
  if (!track) return;
  track.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      if (img.src.endsWith(".svg")) { img.src = img.src.replace(/\.svg$/, ".png"); return; }
      const t = document.createElement("span");
      t.textContent = img.alt;
      img.replaceWith(t);
    });
  });
  // Deuxième exemplaire pour que le défilement boucle sans coupure
  const clone = track.cloneNode(true);
  clone.setAttribute("aria-hidden", "true");
  clone.querySelectorAll("img").forEach((i) => (i.alt = ""));
  track.parentElement.append(clone);
})();
