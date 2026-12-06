export const SITE = {
  nom: 'BTS CIEL',
  sousTitre: 'Cours, TP, comptes rendus et emploi du temps de la classe',
  fuseau: 'Europe/Paris',
};

export const SECTIONS = {
  cours: {
    titre: 'Cours',
    court: 'Cours',
    dossier: 'cours',
    icone: 'cours',
    description: 'Les cours de chaque prof, chapitre par chapitre, avec résumé, exemples et entraînement.',
    vide: 'Les cours arrivent bientôt.',
  },
  tp: {
    titre: 'Travaux pratiques',
    court: 'TP',
    dossier: 'tp',
    icone: 'tp',
    description: 'Les sujets de TP et leurs fichiers, prêts à télécharger.',
    vide: 'Aucun TP pour le moment.',
  },
  cr: {
    titre: 'Comptes rendus',
    court: 'CR',
    dossier: 'comptes-rendus',
    icone: 'cr',
    description: 'Les comptes rendus de TP.',
    vide: 'Aucun compte rendu pour le moment.',
  },
  notes: {
    titre: 'Notes des profs',
    court: 'Notes',
    dossier: 'notes-profs',
    icone: 'notes',
    description: "Ce que les profs ont dit en cours et qui n'est pas sur Pronote.",
    vide: 'Aucune note pour le moment.',
  },
} as const;

export type SectionKey = keyof typeof SECTIONS;
export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[];

/**
 * Profs : chacun sa couleur (palette Radix) et son icône (Lucide).
 * `pronote` = le nom tel qu'il arrive de Pronote. `cle` = la valeur à mettre
 * dans `prof:` en tête des fichiers .md (cours, TP, CR, notes).
 * L'ordre ici = l'ordre des sections sur le site.
 */
export type Ressource = { nom: string; chemin: string };
export const PROFS: { cle: string; nom: string; pronote: string; matiere: string; couleur: string; icone: string; ressources?: Ressource[] }[] = [
  { cle: 'de-cecco', nom: 'E. De Cecco', pronote: 'DE CECCO E.', matiere: 'Informatique — programmation web', couleur: 'grass', icone: 'code',
    ressources: [{ nom: 'Par où commencer (méthode de révision)', chemin: 'cours/de-cecco/par-ou-commencer.pdf' }, { nom: 'Fiche de révision JS & PHP (TP3 à TP6)', chemin: 'cours/de-cecco/revision-js-php.pdf' }] },
  { cle: 'leroy', nom: 'J. Leroy', pronote: 'LEROY J.', matiere: 'Informatique & réseaux', couleur: 'cyan', icone: 'reseau',
    ressources: [{ nom: 'Mémo des commandes Linux (chapitres 1 à 9, TP1 à TP5)', chemin: 'cours/leroy/memo-commandes.pdf' }] },
  { cle: 'el-handouz', nom: 'M. El Handouz', pronote: 'EL HANDOUZ M.', matiere: 'Mathématiques', couleur: 'blue', icone: 'maths' },
  { cle: 'salamat', nom: 'A. Salamat', pronote: 'SALAMAT A.', matiere: 'Physique-chimie', couleur: 'amber', icone: 'physique' },
  // E. De Cecco fait aussi de la physique (chapitre 3) : clé à part pour ne pas mélanger avec ses cours de web
  { cle: 'de-cecco-physique', nom: 'E. De Cecco', pronote: 'DE CECCO E.', matiere: 'Physique-chimie', couleur: 'amber', icone: 'physique' },
  // Même prof, autre matière : clé à part pour que ses TP et chapitres d'info ne se mélangent pas à la physique
  { cle: 'salamat-info', nom: 'A. Salamat', pronote: 'SALAMAT A.', matiere: 'Informatique — C++', couleur: 'orange', icone: 'cpp' },
  { cle: 'neou', nom: 'B. Neou', pronote: 'NEOU B.', matiere: 'Informatique — C++', couleur: 'indigo', icone: 'accolades',
    ressources: [{ nom: 'Cours C++ complet, du TP01 au TP06', chemin: 'cours/neou/cours-cpp.pdf' }, { nom: 'Fiche de révision C++', chemin: 'cours/neou/fiche-revision-cpp.pdf' }] },
  { cle: 'kyte', nom: 'R. Kyte', pronote: 'KYTE R.', matiere: 'Anglais', couleur: 'tomato', icone: 'langues' },
  { cle: 'inocencio', nom: 'A. Inocencio', pronote: 'INOCENCIO A.', matiere: 'Culture générale et expression', couleur: 'violet', icone: 'plume' },
];

/**
 * Matières : nom affiché + couleur (palette Radix).
 * `alias` = les noms tels qu'ils arrivent de Pronote ou des fichiers .md
 * (comparés sans accents, ni casse, ni ponctuation).
 */
export const MATIERES = [
  { cle: 'info', nom: 'Informatique & réseaux', court: 'Info & réseaux', couleur: 'grass',
    alias: ['INFORMATIQUE&RESEAUX', 'Informatique', 'Réseaux', 'Informatique et réseaux'] },
  { cle: 'maths', nom: 'Mathématiques', court: 'Maths', couleur: 'blue',
    alias: ['MATHEMATIQUES', 'Maths'] },
  { cle: 'physique', nom: 'Physique-chimie', court: 'Physique', couleur: 'amber',
    alias: ['PHYSIQUE-CHIMIE', 'Physique'] },
  { cle: 'anglais', nom: 'Anglais', court: 'Anglais', couleur: 'tomato',
    alias: ['ANGLAIS LV1', 'Anglais'] },
  { cle: 'anglais-spe', nom: 'Enseignement en anglais', court: 'Ens. anglais', couleur: 'pink',
    alias: ['ENS.SPEC. EN ANGLAIS'] },
  { cle: 'cge', nom: 'Culture générale', court: 'Culture G.', couleur: 'violet',
    alias: ['CULTURE GENE.ET EXPR', 'Culture générale et expression'] },
  { cle: 'ap', nom: 'Accompagnement perso.', court: 'AP', couleur: 'jade',
    alias: ['ACCOMPAGNEMT. PERSO.', 'Accompagnement personnalisé'] },
] as const;

/**
 * Matières d'apprentissage : l'axe principal du site (Apprendre, Cours, TP, Contrôles, Bibliothèque).
 * Le prof reste affiché comme information. `profs` = clés de PROFS ; plusieurs profs = plusieurs
 * séries de chapitres/TP (ex. C++ : deux profs, mêmes sujets de TP, chacun ses chapitres).
 * `description` : seulement ce que le contenu réel du site couvre.
 */
export type Discipline = { cle: string; nom: string; court: string; couleur: string; icone: string; profs: string[]; description: string };
export const DISCIPLINES: Discipline[] = [
  { cle: 'maths', nom: 'Mathématiques', court: 'Maths', couleur: 'blue', icone: 'maths', profs: ['el-handouz'],
    description: 'Études de fonctions et nombres complexes : cours, fiches, exercices corrigés et figures interactives.' },
  { cle: 'physique', nom: 'Physique', court: 'Physique', couleur: 'amber', icone: 'physique', profs: ['salamat', 'de-cecco-physique'],
    description: "Mesures à l'oscilloscope, dipôles et filtres RC, diagramme de Bode : à partir des TP." },
  { cle: 'cpp', nom: 'C++', court: 'C++', couleur: 'orange', icone: 'cpp', profs: ['salamat-info', 'neou'],
    description: 'Premiers programmes, conditions, boucles, fonctions et tableaux en C++, avec un éditeur exécutable.' },
  { cle: 'linux', nom: 'Linux / Bash', court: 'Linux', couleur: 'cyan', icone: 'reseau', profs: ['leroy'],
    description: 'Système de fichiers, droits, commandes, utilisateurs, redirections et scripts Bash sur Debian.' },
  { cle: 'web', nom: 'Développement web', court: 'Web', couleur: 'grass', icone: 'code', profs: ['de-cecco'],
    description: 'HTML, CSS, JavaScript, expressions régulières, AJAX et PHP, autour du fil rouge du site météo.' },
  { cle: 'anglais', nom: 'Anglais', court: 'Anglais', couleur: 'tomato', icone: 'langues', profs: ['kyte'],
    description: 'Contenu non disponible pour le moment.' },
  { cle: 'cge', nom: 'Culture générale', court: 'Culture G.', couleur: 'violet', icone: 'plume', profs: ['inocencio'],
    description: 'Contenu non disponible pour le moment.' },
];
