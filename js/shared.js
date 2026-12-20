export const COLORS = {
  orange: {name:"Naranja", hex:"#F98F01"},
  blue:   {name:"Azul", hex:"#0C00F6"},
  green:  {name:"Verde", hex:"#0D7B00"},
  yellow: {name:"Amarillo", hex:"#FFD601"},
  red:    {name:"Rojo", hex:"#FF0203"},
  purple: {name:"Violeta", hex:"#83007D"}
};
export const COLOR_KEYS = Object.keys(COLORS);

export function makeRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => alphabet[b % alphabet.length]).join("");
}

export function renderPips(element, value) {
  const positions = {
    1:[4], 2:[0,8], 3:[0,4,8], 4:[0,2,6,8],
    5:[0,2,4,6,8], 6:[0,2,3,5,6,8]
  };
  element.innerHTML = "";
  for (let i=0;i<9;i++) {
    const pip = document.createElement("span");
    if (positions[value].includes(i)) pip.className = "pip";
    element.appendChild(pip);
  }
}

export function randomIndex(max) {
  // Rechazo de valores para evitar el pequeño sesgo del operador módulo.
  const limit = Math.floor(256 / max) * max;
  const byte = new Uint8Array(1);
  do { crypto.getRandomValues(byte); } while (byte[0] >= limit);
  return byte[0] % max;
}
