export function scrollToHashId(id?: string) {
  if (typeof window === "undefined") return;
  const target = (id ?? window.location.hash.replace(/^#/, "")).trim();
  if (!target) return;
  const el = document.getElementById(target);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}
