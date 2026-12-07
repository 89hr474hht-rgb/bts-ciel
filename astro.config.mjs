// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// SITE_URL et BASE_PATH sont fournis automatiquement par GitHub Pages
// (voir .github/workflows/deploy.yml). En local : http://localhost:4321/
// Préfixe des pages (GitHub Pages sert le site sous /bts-ciel/) : les redirections doivent l'inclure
const base = (process.env.BASE_PATH || '/').replace(/\/$/, '');
const vers = (chemin) => `${base}${chemin}`;

export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  integrations: [mdx()],
  // Chapitres LEROY renumérotés dans l'ordre du prof (déc. 2026) : les anciens liens restent valables
  redirects: {
    // « Documents » devient « Bibliothèque » (déc. 2026)
    '/documents/': vers('/bibliotheque/'),
    // Révisions de contrôle du 7 décembre retirées : on renvoie vers les chapitres
    '/cours/el-handouz-02-revision-complexes/': vers('/cours/el-handouz-02-nombres-complexes/'),
    '/cours/el-handouz-02-revision-complexes/entrainement/': vers('/cours/el-handouz-02-nombres-complexes/entrainement/'),
    '/cours/de-cecco-physique-03-revision-signaux-alternatifs/': vers('/cours/de-cecco-physique-03-signaux-alternatifs/'),
    '/cours/de-cecco-physique-03-revision-signaux-alternatifs/entrainement/': vers('/cours/de-cecco-physique-03-signaux-alternatifs/entrainement/'),
    '/cours/leroy-01-droits/': vers('/cours/leroy-03-droits/'),
    '/cours/leroy-01-droits/entrainement/': vers('/cours/leroy-03-droits/entrainement/'),
    '/cours/leroy-02-commandes/': vers('/cours/leroy-04-commandes/'),
    '/cours/leroy-02-commandes/entrainement/': vers('/cours/leroy-04-commandes/entrainement/'),
    '/cours/leroy-03-utilisateurs/': vers('/cours/leroy-06-utilisateurs/'),
    '/cours/leroy-03-utilisateurs/entrainement/': vers('/cours/leroy-06-utilisateurs/entrainement/'),
    '/cours/leroy-04-caracteres-speciaux/': vers('/cours/leroy-05-caracteres-speciaux/'),
    '/cours/leroy-04-caracteres-speciaux/entrainement/': vers('/cours/leroy-05-caracteres-speciaux/entrainement/'),
    '/cours/leroy-05-entrees-sorties/': vers('/cours/leroy-07-entrees-sorties/'),
    '/cours/leroy-05-entrees-sorties/entrainement/': vers('/cours/leroy-07-entrees-sorties/entrainement/'),
    '/cours/leroy-06-scripts-bases/': vers('/cours/leroy-08-scripts-bases/'),
    '/cours/leroy-06-scripts-bases/entrainement/': vers('/cours/leroy-08-scripts-bases/entrainement/'),
    '/cours/leroy-07-scripts-decisions-boucles/': vers('/cours/leroy-09-scripts-decisions-boucles/'),
    '/cours/leroy-07-scripts-decisions-boucles/entrainement/': vers('/cours/leroy-09-scripts-decisions-boucles/entrainement/'),
  },
  markdown: {
    shikiConfig: { themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' } },
  },
});
