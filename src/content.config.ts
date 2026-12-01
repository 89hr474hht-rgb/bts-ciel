import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const fichier = z.object({
  nom: z.string(),
  /** Chemin dans public/fichiers/, ex. "tp/tp4-vlan.pdf" */
  chemin: z.string(),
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
    loader: glob({ pattern: '**/[^_]*.md', base: `./src/content/${nom}` }),
    schema,
  });

export const collections = {
  cours: dossier('cours'),
  tp: dossier(
    'tp',
    commun.extend({
      numero: z.number().optional(),
      /** ex. "original", "v2 — corrigée" */
      version: z.string().optional(),
    }),
  ),
  cr: dossier('comptes-rendus'),
  notes: dossier('notes-profs'),
  manuel: defineCollection({
    loader: file('src/data/manuel.yaml'),
    schema: z.object({
      type: z.enum(['devoir', 'controle', 'info', 'rappel']),
      date: z.coerce.date(),
      matiere: z.string().optional(),
      titre: z.string(),
      details: z.string().optional(),
    }),
  }),
};
