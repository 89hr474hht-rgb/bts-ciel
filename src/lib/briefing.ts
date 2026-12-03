/**
 * Le « point du jour » de l'accueil : trois faits courts tirés de la liste « À venir ».
 * Fonctions pures, utilisées au build (premier affichage) puis dans le navigateur (date du jour réelle).
 */
export type Mini = { j: string; t: 'controle' | 'oral' | 'devoir' | 'rappel' | 'info'; m?: string; ti: string };
export type Fait = { label: string; valeur: string; note?: string; ton?: 'now' | 'danger' };

const LIB = { controle: 'contrôle', oral: 'oral', devoir: 'devoir', rappel: 'rappel', info: 'info' } as const;
const maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const min = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** « de maths », « d'anglais » */
const de = (m: string) => (/^[aeiouyhéèêâî]/i.test(m) ? `d'${m}` : `de ${m}`);

export function plusJours(iso: string, n: number): string {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const ecart = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const date = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o }).format(new Date(iso + 'T12:00:00Z'));

/** « Oral d'anglais, contrôle de maths » (sans doublon, deux au plus) */
function liste(items: Mini[]): string {
  const noms = [...new Set(items.map((i) => (i.m ? `${LIB[i.t]} ${de(min(i.m))}` : i.ti)))];
  const tete = noms.slice(0, 2).join(', ');
  return maj(noms.length > 2 ? `${tete} et ${noms.length - 2} autre${noms.length > 3 ? 's' : ''}` : tete);
}
export function quand(auj: string, iso: string): string {
  const n = ecart(auj, iso);
  return n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : `dans ${n} jours`;
}

export function faits(tous: Mini[], auj: string): Fait[] {
  const items = tous.filter((i) => i.t !== 'info' && i.j >= auj);
  const out: Fait[] = [];

  // 1. Aujourd'hui, sinon demain
  const dem = plusJours(auj, 1);
  const ajd = items.filter((i) => i.j === auj);
  const dmn = items.filter((i) => i.j === dem);
  let vu = auj;
  if (ajd.length) out.push({ label: "Aujourd'hui", valeur: liste(ajd), ton: 'now' });
  else if (dmn.length) { out.push({ label: 'Demain', valeur: liste(dmn), ton: 'now' }); vu = dem; }
  else out.push({ label: "Aujourd'hui", valeur: 'Rien de prévu' });

  // 2. Prochaine évaluation, après le jour déjà cité
  const eval1 = items.find((i) => (i.t === 'controle' || i.t === 'oral') && i.j > vu);
  if (eval1) {
    const meme = items.filter((i) => i.j === eval1.j && (i.t === 'controle' || i.t === 'oral'));
    const matieres = [...new Set(meme.map((i) => (i.m ? min(i.m) : i.ti)))].join(', ');
    out.push({
      label: meme.some((i) => i.t === 'controle') ? 'Prochain contrôle' : 'Prochain oral',
      valeur: `${maj(date(eval1.j, { weekday: 'long', day: 'numeric' }))} · ${maj(matieres)}`,
      note: quand(auj, eval1.j),
      ton: 'danger',
    });
  } else out.push({ label: 'Prochain contrôle', valeur: 'Aucun annoncé' });

  // 3. Devoirs à rendre dans la semaine
  const fin = plusJours(auj, 7);
  const dev = items.filter((i) => i.t === 'devoir' && i.j <= fin);
  out.push({
    label: "D'ici 7 jours",
    valeur: dev.length ? `${dev.length} devoir${dev.length > 1 ? 's' : ''} à rendre` : 'Aucun devoir à rendre',
    note: dev.length ? `le premier ${quand(auj, dev[0].j)}` : undefined,
  });
  return out;
}
