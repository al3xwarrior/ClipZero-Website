import { initPreview } from "./preview.js";
import { initCompare } from "./compare.js";

document.documentElement.classList.add("js");

initPreview(document.getElementById("preview"));
initCompare(document.getElementById("perf-root"), document.getElementById("feat-root"));

// Trim card frames: a frame of the sample clip tiled along the strip.
const strip = document.querySelector(".trim-demo__strip");
if (strip) strip.style.backgroundImage = 'url("assets/clips/funny-clip.webp")';

// The feature card's clip loops silently, unless motion is reduced.
if (matchMedia("(prefers-reduced-motion: reduce)").matches) document.querySelectorAll(".bcard video").forEach((v) => { v.autoplay = false; v.pause(); });

// Nav: a hairline once the page scrolls, and the current section marked.
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const links = new Map([...document.querySelectorAll(".nav__links a")].map((a) => [a.hash.slice(1), a]));
const spy = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    links.forEach((l) => l.removeAttribute("aria-current"));
    links.get(en.target.id.replace("-features", ""))?.setAttribute("aria-current", "true");
  }
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("#top, #features, #compare, #compare-features, #download").forEach((s) => spy.observe(s));

// Entrance fallback where scroll-driven animations are missing (CSS handles the rest).
if (!CSS.supports("(animation-timeline: view()) and (animation-range: entry)")) {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
}
