export const colorNames = {
  primary: "Cor primária",
  secondary: "Cor secundária",
  accent: "Cor de destaque",
  sidebar: "Fundo do menu lateral",
  menuText: "Texto do menu lateral",
  selected: "Item selecionado",
  bg: "Fundo principal",
  card: "Fundo dos cards",
  ink: "Cor dos textos",
  button: "Cor dos botões",
  line: "Cor das bordas",
};
export const original = {
  primary: "#D9152A",
  secondary: "#656972",
  accent: "#FA293C",
  sidebar: "#101114",
  menuText: "#C8CBD2",
  selected: "#D9152A",
  bg: "#F6F7F9",
  card: "#FFFFFF",
  ink: "#18191E",
  button: "#D9152A",
  line: "#E5E6EA",
};
export const presets: Record<string, typeof original> = {
  Original: original,
  Claro: {
    ...original,
    sidebar: "#FFFFFF",
    menuText: "#303548",
    bg: "#F4F6FA",
    selected: "#343A4A",
    button: "#343A4A",
    primary: "#404A66",
    accent: "#7951BE",
  },
  Escuro: {
    ...original,
    bg: "#121316",
    card: "#1C1E23",
    ink: "#FAFAFA",
    secondary: "#B3B6BF",
    line: "#454851",
    primary: "#FF6371",
  },
  "Azul corporativo": {
    ...original,
    sidebar: "#102545",
    menuText: "#DEEAFB",
    selected: "#2057AB",
    primary: "#1659BA",
    button: "#164DA8",
    secondary: "#51637D",
    accent: "#1689DA",
    bg: "#F1F5FB",
    line: "#CED9E9",
    ink: "#122947",
  },
};
export const initial = {
  name: "Minha empresa",
  slogan: "",
  title: "Gestão 3D",
  logo: "",
  icon: "",
  favicon: "",
  preset: "Original",
  colors: original,
};
export type Theme = typeof initial;
export const hex = (s: string) =>
  typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);
function brightness(s: string) {
  const rgb = [1, 3, 5]
    .map((i) => parseInt(s.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
export function contrast(a: string, b: string) {
  const x = brightness(a),
    y = brightness(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export const foreground = (bg: string) =>
  contrast(bg, "#FFFFFF") >= 4.5 ? "#FFFFFF" : "#000000";
export function warnings(c: Theme["colors"]) {
  const invalid = Object.keys(original).filter((k) => !hex(c[k]));
  if (invalid.length)
    return [
      "Informe HEX com seis dígitos em " +
        invalid.map((k) => colorNames[k]).join(", "),
    ];
  const pairs = [
    ["menuText", "sidebar"],
    ["ink", "bg"],
    ["ink", "card"],
    ["secondary", "card"],
    ["secondary", "bg"],
  ];
  return pairs
    .filter(([a, b]) => contrast(c[a], c[b]) < 4.5)
    .map(
      ([a, b]) =>
        colorNames[a] +
        " sobre " +
        colorNames[b].toLowerCase() +
        " • contraste " +
        contrast(c[a], c[b]).toFixed(2) +
        ":1. Mínimo de 4,5:1.",
    );
}
export function themeStyle(c: Theme["colors"]) {
  const vars = Object.fromEntries(
    Object.entries(c).map(([key, v]) => [
      "--" + key,
      hex(v) ? v : original[key],
    ]),
  );
  const dark = brightness(c.card) < 0.18;
  const accessible = (v: string) =>
    contrast(c.card, v) >= 4.5 && contrast(c.bg, v) >= 4.5 ? v : c.ink;
  return {
    ...vars,
    "--onButton": foreground(c.button),
    "--onSelected": foreground(c.selected),
    "--soft": c.secondary,
    "--link": accessible(c.primary),
    "--focus": contrast(c.card, c.primary) >= 3 ? c.primary : c.ink,
    "--success": accessible(dark ? "#59DCB0" : "#116348"),
    "--danger": accessible(dark ? "#FF8A98" : "#B81930"),
    "--info": accessible(dark ? "#93CBFF" : "#15519C"),
    "--warning": accessible(dark ? "#FFCA83" : "#864400"),
    colorScheme: dark ? "dark" : "light",
  };
}
