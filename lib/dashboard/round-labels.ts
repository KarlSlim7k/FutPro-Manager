/**
 * Etiquetas cortas para el eje de la gráfica por jornada. El nombre completo se
 * muestra aparte (title y tabla accesible).
 */

const STAGES: Array<[RegExp, string]> = [
  [/^(?:dieciseisavos)(?: de final)?/i, "16avos"],
  [/^octavos(?: de final)?/i, "Octavos"],
  [/^cuartos(?: de final)?/i, "Cuartos"],
  [/^semi ?final(?:es)?/i, "Semis"],
  [/^tercer (?:lugar|puesto)/i, "3er lugar"],
  [/^gran final/i, "Gran final"],
  [/^final(?:es)?(?![a-záéíóúñ])/i, "Final"],
];

const QUALIFIERS: Record<string, string> = {
  ida: "ida",
  vuelta: "vta.",
  administrativo: "adm.",
  default: "def.",
};

const MAX_UNKNOWN_LENGTH = 12;

function shortQualifier(rest: string): string {
  const words = rest.replace(/[-–—·:()]+/g, " ").trim();
  if (!words) return "";
  const known = QUALIFIERS[words.toLowerCase()];
  if (known) return ` ${known}`;
  return words.length <= 4 ? ` ${words}` : ` ${words.slice(0, 3)}.`;
}

function shortRoundLabel(name: string): string {
  const clean = name.replace(/\s+/g, " ").trim();

  const round = /^jornada (\d+)(.*)$/i.exec(clean);
  if (round) return `J${round[1]}${shortQualifier(round[2])}`;

  for (const [pattern, short] of STAGES) {
    const match = pattern.exec(clean);
    if (match) return `${short}${shortQualifier(clean.slice(match[0].length))}`;
  }

  return clean.length <= MAX_UNKNOWN_LENGTH
    ? clean
    : `${clean.slice(0, MAX_UNKNOWN_LENGTH - 1).trimEnd()}…`;
}

/**
 * Acorta los nombres de una misma gráfica. Nunca devuelve dos etiquetas iguales:
 * las repetidas se numeran ("Semis", "Semis 2").
 */
export function shortRoundLabels(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const base = shortRoundLabel(name);
    let label = base;
    for (let n = 2; used.has(label.toLowerCase()); n++) {
      label = `${base} ${n}`;
    }
    used.add(label.toLowerCase());
    return label;
  });
}
