// Inventaire des documents publiés (CSV, séparateur « ; ») : un fichier par ligne, avec son statut.
// Calculé à la compilation à partir de la même source que la page Bibliothèque.
import { documents, NATURES, ORIGINES } from '../../lib/documents';
import { DISCIPLINES, PROFS } from '../../site.config';

export async function GET() {
  const champ = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const nomProf = (cle: string) => PROFS.find((p) => p.cle === cle)?.nom ?? cle;
  const lignes = [['chemin', 'nom', 'statut', 'type', 'matiere', 'profs', 'format', 'taille', 'pages', 'copies_identiques', 'note'].join(';')];
  for (const d of await documents()) {
    lignes.push([
      d.chemin, d.nom, ORIGINES[d.origine].court, NATURES[d.nature],
      DISCIPLINES.find((x) => x.cle === d.discipline)?.nom ?? d.discipline,
      d.profs.map(nomProf).join(', '), d.format, d.taille ?? '',
      d.rattachements.map((r) => r.titre).join(' | '), d.autresChemins.join(' | '), d.note ?? '',
    ].map(champ).join(';'));
  }
  return new Response('﻿' + lignes.join('\n') + '\n', { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
}
