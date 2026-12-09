import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const fichier = z.object({
  nom: z.string(),
  /** Chemin dans public/fichiers/, ex. "tp/tp4-vlan.pdf" */
  chemin: z.string(),
  /** Pour les cours : « complet » = le cours PDF, « resume » = la fiche résumé PDF */
  role: z.enum(['complet', 'resume']).optional(),
  /**
   * « prof » = document original distribué par le prof, jamais modifié ;
   * « refait » = version rédigée ou refaite pour réviser (site ou élève) ;
   * « copie » = copie d'un original modifiée (masquage, fichier déjà complété, reconstitution) : expliquer dans `note`.
   */
  origine: z.enum(['prof', 'refait', 'copie']).optional(),
  /** Nature du document (sinon devinée) : sujet, fichier de départ, cours, fiche, corrigé, complément, script */
  nature: z.enum(['sujet', 'depart', 'cours', 'fiche', 'corrige', 'complement', 'script']).optional(),
  /** Précision affichée avec le fichier (ex. « adresse IP masquée ») */
  note: z.string().optional(),
});

const commun = z.object({
  titre: z.string(),
  matiere: z.string(),
  /** Clé du prof (voir PROFS dans src/site.config.ts), ex. « de-cecco » */
  prof: z.string().optional(),
  date: z.coerce.date(),
  resume: z.string().optional(),
  tags: z.array(z.string()).default([]),
  fichiers: z.array(fichier).default([]),
  /** true = pas affiché sur le site */
  brouillon: z.boolean().default(false),
});

// Les fichiers qui commencent par "_" (ex. _modele.md) sont ignorés.
const dossier = (nom: string, schema = commun) =>
  defineCollection({
    loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: `./src/content/${nom}` }),
    schema,
  });

// --- Quiz -----------------------------------------------------------------------
const base = {
  id: z.string(),
  /** Clé d'un thème (voir `themes`), sert aux statistiques */
  theme: z.string(),
  question: z.string(),
  /** Code affiché avec la question (optionnel) */
  code: z.string().optional(),
  explication: z.string(),
  /** Indice proposé avant de répondre : aide à raisonner sans donner la réponse */
  indice: z.string().optional(),
  /** Figure affichée avec la question (maths) : courbe, tableau ou plan complexe */
  graphe: z.any().optional(),
  tableau: z.any().optional(),
  plan: z.any().optional(),
};
const question = z.discriminatedUnion('type', [
  z.object({
    ...base,
    type: z.literal('qcm'),
    choix: z.array(z.string()).min(2),
    /** Index (0 = premier choix) — un tableau si plusieurs bonnes réponses */
    reponse: z.union([z.number(), z.array(z.number())]),
    /** Explication propre à chaque choix (même ordre que `choix`), affichée quand ce choix est sélectionné */
    explications: z.array(z.string()).optional(),
  }),
  z.object({
    ...base,
    type: z.literal('saisie'),
    /** Réponses acceptées, comparées selon les règles du langage (voir src/lib/correcteur.ts) : lister chaque variante valide */
    reponses: z.array(z.string()).min(1),
    /** Expressions régulières acceptées en plus (testées sur la réponse brute, seulement si elle est bien formée) */
    motifs: z.array(z.string()).default([]),
    /** Langage de la réponse (sinon celui du quiz) : bash, cpp, js, php, css, html, regex, sortie (affichage d'un programme), texte */
    langage: z.enum(['bash', 'cpp', 'js', 'php', 'css', 'html', 'regex', 'sortie', 'texte']).optional(),
    /** La réponse type montrée après correction */
    solution: z.string(),
    /** Expression attendue (maths) : toute écriture équivalente est acceptée, ex. « 3x^2-4 » */
    expr: z.string().optional(),
    placeholder: z.string().optional(),
    /** true = respecter la casse */
    casse: z.boolean().default(false),
  }),
]);

export const collections = {
  cours: dossier(
    'cours',
    commun.extend({
      /** Numéro du chapitre chez ce prof (1, 2, 3…) ; 0 = révision temporaire de plusieurs chapitres (affichée « Révision ») */
      chapitre: z.number(),
      /** « Ce que tu vas voir » : 3 à 6 points */
      objectifs: z.array(z.string()).default([]),
      /** Durée de lecture estimée, ex. « 15 min » */
      duree: z.string().optional(),
      /** Numéros des TP liés à ce cours (affichés en haut de la page), ex. [1] */
      tp: z.array(z.number()).default([]),
      /** Ce qu'il faut savoir avant de commencer */
      prerequis: z.array(z.string()).default([]),
      /** Statut du contenu (affiché en haut du chapitre) : sur quoi il s'appuie, ce qui a été vérifié, ce qui reste à vérifier */
      sources: z.string().optional(),
      verification: z.string().optional(),
      aVerifier: z.array(z.string()).default([]),
      /**
       * Page temporaire (révision d'un contrôle) : avec `brouillon: true`, elle reste absente des listes,
       * mais sa page et son entraînement sont publiés jusqu'à cette date (heure comprise), puis disparaissent.
       */
      jusqua: z.coerce.date().optional(),
    }),
  ),
  tp: dossier(
    'tp',
    commun.extend({
      numero: z.number().optional(),
      /** true = le sujet manque : carte « Document absent », sans page ni fichiers */
      absent: z.boolean().default(false),
      /** ex. "original", "v2 — corrigée" */
      version: z.string().optional(),
      /** Date réelle de la séance, si elle est connue (sinon rien n'est affiché : `date` = mise en ligne) */
      seance: z.coerce.date().optional(),
      /** Préparation : matériel, logiciels, VM, prérequis */
      preparation: z.array(z.string()).default([]),
      /** Consignes de sécurité (commandes destructives, comptes, serveur, équipement…) */
      securite: z.array(z.string()).default([]),
      /** Statut du contenu de la page (comme pour les cours) */
      sources: z.string().optional(),
      verification: z.string().optional(),
      aVerifier: z.array(z.string()).default([]),
    }),
  ),
  /**
   * Contrôles des profs, rendus et corrigés : sujet retranscrit (questions seules, jamais la copie d'un élève)
   * et correction question par question avec auto-correction. Composants : <Question>, <Correction>, <Encadre>.
   */
  controles: dossier(
    'controles',
    commun.extend({
      /** Numéro du contrôle chez ce prof */
      numero: z.number(),
      /** Date du contrôle, si elle est connue (sinon rien n'est affiché : `date` = mise en ligne) */
      passe: z.coerce.date().optional(),
      /** ex. « 15 minutes » */
      duree: z.string().optional(),
      /** ex. « Cours et calculatrice non autorisés » */
      conditions: z.string().optional(),
      /** Total des points (le barème de chaque question est dans le texte) */
      bareme: z.number().default(20),
      /** Chapitres à revoir (id des cours) et TP liés (numéros chez le même prof) */
      cours: z.array(z.string()).default([]),
      tp: z.array(z.number()).default([]),
      sources: z.string().optional(),
      verification: z.string().optional(),
      aVerifier: z.array(z.string()).default([]),
    }),
  ),
  cr: dossier('comptes-rendus'),
  notes: dossier('notes-profs'),
  quiz: defineCollection({
    loader: glob({ pattern: '**/[^_]*.{yaml,yml}', base: './src/content/quiz' }),
    schema: z.object({
      /** id du cours (nom du fichier sans extension) */
      cours: z.string(),
      /** true = les textes contiennent des formules entre $…$ et un clavier de symboles est proposé */
      maths: z.boolean().default(false),
      /** Langage par défaut des réponses tapées (hors maths) */
      langage: z.enum(['bash', 'cpp', 'js', 'php', 'css', 'html', 'regex', 'sortie', 'texte']).default('texte'),
      themes: z.record(z.string(), z.object({ titre: z.string(), ancre: z.string().optional() })),
      quiz: z.array(question).default([]),
      test: z.array(question).default([]),
    }),
  }),
  /** Exercices corrigés d'un cours : même nom de fichier que le cours (onglet « Exercices ») */
  exercices: defineCollection({
    loader: glob({ pattern: '**/[^_]*.mdx', base: './src/content/exercices' }),
    schema: z.object({ titre: z.string(), intro: z.string().optional() }),
  }),
  manuel: defineCollection({
    loader: file('src/data/manuel.yaml'),
    schema: z.object({
      type: z.enum(['devoir', 'controle', 'oral', 'info', 'rappel']),
      date: z.coerce.date(),
      matiere: z.string().optional(),
      /** Clé du prof (PROFS dans site.config.ts), affiché à côté de la matière */
      prof: z.string().optional(),
      titre: z.string(),
      details: z.string().optional(),
      /** Consignes, une par ligne */
      points: z.array(z.string()).default([]),
      /** Liens donnés par le prof (fiche, vidéo, ressource externe) */
      liens: z.array(z.object({ nom: z.string(), url: z.string() })).optional(),
      /** Pages du site à ouvrir (sinon trouvées automatiquement : même prof, même matière, TP ou notions cités) */
      voir: z.array(z.object({ nom: z.string(), lien: z.string(), type: z.enum(['cours', 'tp', 'quiz']).default('cours') })).optional(),
      /** true = informations incomplètes (affiche « À préciser ») */
      apreciser: z.boolean().default(false),
    }),
  }),
  /** Version claire des devoirs Pronote, rattachée au texte d'origine (voir src/lib/afaire.ts) */
  reecrits: defineCollection({
    loader: file('src/data/devoirs-reecrits.yaml'),
    schema: z.object({
      jour: z.string(),
      origine: z.string(),
      titre: z.string(),
      details: z.string().optional(),
      points: z.array(z.string()).default([]),
      type: z.enum(['devoir', 'controle', 'oral']).default('devoir'),
      /** infos incomplètes → étiquette « À préciser » */
      apreciser: z.boolean().optional(),
      /** id d'un ajout de manuel.yaml qui dit déjà tout */
      couvertPar: z.string().optional(),
    }),
  }),
};
