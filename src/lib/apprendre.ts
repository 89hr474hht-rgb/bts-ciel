/** Données de l'espace « Apprendre » : chapitres, TP, exercices et quiz par matière (compilation). */
import { getCollection } from 'astro:content';
import { DISCIPLINES, PROFS, type Discipline } from '../site.config';

export async function parDiscipline() {
  const cours = (await getCollection('cours', (e: any) => !e.data.brouillon)) as any[];
  const tps = (await getCollection('tp', (e: any) => !e.data.brouillon)) as any[];
  const quiz = new Map(((await getCollection('quiz')) as any[]).map((q) => [q.data.cours, q.data]));
  const exos = new Set(((await getCollection('exercices')) as any[]).map((x) => x.id));
  return DISCIPLINES.map((d: Discipline) => {
    const profs = d.profs.map((c) => PROFS.find((p) => p.cle === c)!).filter(Boolean);
    const series = profs.map((p) => ({
      prof: p,
      chapitres: cours.filter((c) => c.data.prof === p.cle).sort((a, b) => a.data.chapitre - b.data.chapitre),
      tps: tps.filter((t) => t.data.prof === p.cle).sort((a, b) => (a.data.numero ?? 99) - (b.data.numero ?? 99)),
    }));
    const chapitres = series.flatMap((s) => s.chapitres);
    return {
      ...d,
      profsInfos: profs,
      series,
      nbChapitres: chapitres.length,
      nbTp: series.flatMap((s) => s.tps).filter((t) => !t.data.absent).length,
      nbExercices: chapitres.filter((c) => exos.has(c.id)).length,
      nbQuiz: chapitres.filter((c) => quiz.has(c.id)).length,
      quiz,
      exos,
      vide: chapitres.length === 0 && series.every((s) => s.tps.length === 0),
    };
  });
}
