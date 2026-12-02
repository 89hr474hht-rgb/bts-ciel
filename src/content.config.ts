import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const fichier = z.object({
  nom: z.string(),
  /** Chemin dans public/fichiers/, ex. "tp/tp4-vlan.pdf" */
  chemin: z.string(),
  /** Pour les cours : « complet » = le cours PDF, « resume » = la fiche résumé PDF */
  role: z.enum(['complet', 'resume']).optional(),
  /** « prof » = document original distribué par le prof ; « refait » = version réécrite pour réviser */
  origine: z.enum(['prof', 'refait']).optional(),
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
  }),
  z.object({
    ...base,
    type: z.literal('saisie'),
    /** Réponses acceptées (comparées sans tenir compte des espaces, de la casse ni des guillemets) */
    reponses: z.array(z.string()).min(1),
    /** Expressions régulières acceptées en plus (optionnel) */
    motifs: z.array(z.string()).default([]),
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
      /** Numéro du chapitre chez ce prof (1, 2, 3…) */
      chapitre: z.number(),
      /** « Ce que tu vas voir » : 3 à 6 points */
      objectifs: z.array(z.string()).default([]),
      /** Durée de lecture estimée, ex. « 15 min » */
      duree: z.string().optional(),
      /** Numéros des TP liés à ce cours (affichés en haut de la page), ex. [1] */
      tp: z.array(z.number()).default([]),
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
      /** id d'un ajout de manuel.yaml qui dit déjà tout */
      couvertPar: z.string().optional(),
    }),
  }),
};
