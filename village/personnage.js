/* =========================================================
   PERSONNAGES
   12 enfants peints (img/enfant-01.png … enfant-12.png, et la tête seule
   dans enfant-NN-tete.png). L'enfant choisit le sien et lui donne un prénom.
   Utilisation :  Perso.svg(look, "full" | "bust" | "head")  -> balise <img>
   Un « look » est un petit objet : { kid } (numéro de 0 à 11).
   Pour ajouter des enfants : déposer enfant-13.png (+ enfant-13-tete.png)
   et augmenter COUNT.
   ========================================================= */
"use strict";
window.Perso = (() => {
const COUNT = 12;
const num = look => {
  const k = Number.isInteger(look?.kid) ? look.kid : migrateIndex(look);
  return String((((k % COUNT) + COUNT) % COUNT) + 1).padStart(2, "0");
};
const file = (look, view) => `img/enfant-${num(look)}${view === "head" ? "-tete" : ""}.png`;

// garde le nom « svg » : c'est lui que tout le jeu appelle
function svg(look, view = "full") {
  return `<img class="perso perso-${view}" src="${file(look, view)}" alt="" draggable="false">`;
}

const NAMES = ["Léa", "Noah", "Jade", "Lucas", "Manon", "Hugo", "Inès", "Louis", "Zoé", "Nathan", "Chloé", "Tom",
  "Emma", "Léo", "Alice", "Ethan", "Lola", "Gabriel", "Mila", "Adam", "Camille", "Jules", "Sarah", "Théo"];

const random = () => ({ kid: Math.floor(Math.random() * COUNT) });

// Anciens personnages (dessinés en code, ou images Fluent) : on choisit toujours
// le même enfant pour une même ancienne apparence
function migrateIndex(old) {
  if (!old) return 0;
  const key = JSON.stringify([old.skin, old.hair, old.hairColor, old.outfit, old.base, old.acc]);
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % COUNT;
}
const migrate = old => ({ kid: migrateIndex(old) });

const DEFAULT_LOOK = { kid: 0 };

return { svg, random, migrate, DEFAULT_LOOK, NAMES, COUNT };
})();
