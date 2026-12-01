export const SITE = {
  nom: 'BTS CIEL',
  sousTitre: 'Cours, TP, comptes rendus et emploi du temps de la classe',
  fuseau: 'Europe/Paris',
};

export const SECTIONS = {
  cours: {
    titre: 'Cours',
    dossier: 'cours',
    description: 'Les cours, matière par matière.',
  },
  tp: {
    titre: 'TP',
    dossier: 'tp',
    description: 'Les sujets de TP originaux et leurs versions mises à jour.',
  },
  cr: {
    titre: 'Comptes rendus',
    dossier: 'comptes-rendus',
    description: 'Les comptes rendus de TP.',
  },
  notes: {
    titre: 'Notes des profs',
    dossier: 'notes-profs',
    description: "Ce que les profs ont dit en cours et qui n'est pas sur Pronote.",
  },
} as const;

export type SectionKey = keyof typeof SECTIONS;
export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[];
