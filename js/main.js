/* =========================================================
   CONFIGURATION DU FORMULAIRE
   ---------------------------------------------------------
   1. Va sur https://web3forms.com, saisis ton adresse email
      et récupère ta clé d'accès gratuite (« Access Key »).
   2. Colle-la ci-dessous dans WEB3FORMS_KEY.
   → Chaque demande t'arrivera alors directement par email.

   Tant que la clé est vide, le bouton ouvre la messagerie
   du visiteur avec un email pré-rempli vers CONTACT_EMAIL.
   ========================================================= */
const WEB3FORMS_KEY = "";                  // ex : "a1b2c3d4-...."
const CONTACT_EMAIL = "cyril.morin.sax@gmail.com"; // ton adresse de réception

document.documentElement.classList.add("js");

/* ---------- Navigation ---------- */
const nav = document.getElementById("nav");
const burger = document.getElementById("burger");

const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

burger.addEventListener("click", () => {
  const open = nav.classList.toggle("is-menu");
  burger.setAttribute("aria-expanded", open);
  document.body.style.overflow = open ? "hidden" : "";
});
document.querySelectorAll("#navLinks a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("is-menu");
    burger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  })
);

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
  { threshold: 0.15 }
);
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 80}ms`;
  io.observe(el);
});

/* ---------- Lightbox galerie ---------- */
const lightbox = document.getElementById("lightbox");
const lbImg = lightbox.querySelector("img");
document.getElementById("bento").addEventListener("click", (e) => {
  const img = e.target.closest(".bento__item")?.querySelector("img");
  if (!img) return; // pas encore de photo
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
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLb(); });

/* ---------- Formulaire de contact ---------- */
const form = document.getElementById("contactForm");
const statusEl = document.getElementById("formStatus");
const submitBtn = document.getElementById("submitBtn");

// Pas de date passée
form.date.min = new Date().toISOString().split("T")[0];

const setStatus = (msg, type) => {
  statusEl.textContent = msg;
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
form.addEventListener("input", (e) => e.target.classList.remove("is-invalid"));

const LABELS = {
  nom: "Nom", email: "Email", telephone: "Téléphone", date: "Date",
  type_evenement: "Type d'événement", lieu: "Lieu", formule: "Formule",
  invites: "Nombre d'invités", message: "Message",
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (form.botcheck.checked) return; // robot
  if (!validate()) {
    setStatus("Merci de compléter les champs obligatoires (*).", "err");
    form.querySelector(".is-invalid")?.focus();
    return;
  }

  const data = Object.fromEntries(new FormData(form));
  delete data.botcheck;

  // --- Sans clé Web3Forms : email pré-rempli ---
  if (!WEB3FORMS_KEY) {
    const body = Object.entries(LABELS)
      .map(([k, label]) => `${label} : ${data[k] || "-"}`)
      .join("\n");
    window.location.href =
      `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(body)}`;
    setStatus("Votre messagerie s'ouvre avec la demande pré-remplie.", "ok");
    return;
  }

  // --- Avec Web3Forms : envoi direct par email ---
  submitBtn.disabled = true;
  submitBtn.textContent = "Envoi en cours…";
  setStatus("");
  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: WEB3FORMS_KEY,
        from_name: "Site Saxophone",
        replyto: data.email,
        ...data,
      }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    form.reset();
    setStatus("Merci ! Votre demande est bien envoyée, je vous réponds très vite.", "ok");
  } catch (err) {
    setStatus(`Oups, l'envoi a échoué. Écrivez-moi directement à ${CONTACT_EMAIL}.`, "err");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Envoyer ma demande";
  }
});

/* ---------- Divers ---------- */
document.getElementById("year").textContent = new Date().getFullYear();
