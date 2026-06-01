export function getTheme(): "dark" | "light" {
  if (typeof window === "undefined") return "dark";
  return (localStorage.getItem("theme") as "dark" | "light") || "dark";
}

export function setTheme(t: "dark" | "light") {
  if (typeof window === "undefined") return;
  localStorage.setItem("theme", t);
  document.documentElement.setAttribute("data-theme", t);
}

export function toggleTheme() {
  setTheme(getTheme() === "dark" ? "light" : "dark");
}
