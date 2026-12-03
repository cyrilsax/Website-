/* Script des pages secondaires (mariage, Paris) : menu + barre de navigation */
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
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();
