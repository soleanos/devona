import "./mobile.css";
import type { HeroConfig } from "./game/data";

// Keep this in sync with the opaque title artwork in mobile.css.
export const coveredTitle = matchMedia(
  "(max-width: 700px), (orientation: landscape) and (max-height: 540px)",
);

export function setupMobileTitle() {
  const options = document.querySelector<HTMLDialogElement>("#game-options")!;
  const controls = document.querySelector<HTMLElement>(".model-import-row")!;
  const dock = controls.parentElement!;
  const placeControls = () => {
    if (!coveredTitle.matches) options.close();
    (coveredTitle.matches ? options : dock).append(controls);
  };
  placeControls();
  coveredTitle.addEventListener("change", placeControls);
  document.getElementById("title-options")!.onclick = () => options.showModal();
  document.getElementById("btn-reset-save")!.addEventListener("click", event => {
    if (!options.open) return;
    if (confirm("Effacer ta progression et recommencer l’aventure ?")) options.close();
    else event.stopImmediatePropagation();
  }, true);
  document.querySelector(".carnet-tabs")!.addEventListener("click", event => {
    if (coveredTitle.matches && event.target instanceof Element) {
      event.target.closest(".carnet-tab")?.scrollIntoView({block: "nearest", inline: "center"});
    }
  });
}

export function showHero(hero: HeroConfig) {
  const cover = document.getElementById("hero-cover")!;
  cover.style.backgroundImage = `url("${hero.portrait}")`;
  document.getElementById("title-screen")!.style.setProperty("--hero", hero.accentHex);
  document.getElementById("focus-name")!.textContent = hero.name;
  document.getElementById("focus-role")!.textContent = `${hero.role} · ${hero.hp} PV`;
  document.getElementById("focus-perk")!.textContent = hero.perk;
}
