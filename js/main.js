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

/* ---------- Jauge de progression (trait doré à gauche) ---------- */
(() => {
  const bar = document.querySelector(".progress i");
  if (!bar) return;
  const update = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    bar.style.transform = `scaleY(${Math.min(1, window.scrollY / max)})`;
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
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
