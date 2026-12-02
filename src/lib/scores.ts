/** Scores des quiz enregistrés sur l'appareil (localStorage). */
export type Essai = { mode: 'quiz' | 'test'; score: number; total: number; date: number };

const lire = (cle: string) => {
  try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch { return null; }
};
export const historique = (id: string): Essai[] => lire(`bts-ciel:quiz-hist:${id}`) ?? [];
export const enCours = (id: string, mode: string): number => Object.keys(lire(`bts-ciel:quiz:${id}:${mode}`)?.reponses ?? {}).length;

/** Remplit les [data-score] à l'intérieur des [data-train] : « Reprendre 3/10 », « 80 % ». */
export function afficherScores() {
  document.querySelectorAll<HTMLElement>('[data-train]').forEach((zone) => {
    const id = zone.dataset.train!;
    const hist = historique(id);
    for (const mode of ['quiz', 'test'] as const) {
      zone.querySelectorAll<HTMLElement>(`[data-score="${mode}"]`).forEach((el) => {
        const fait = enCours(id, mode);
        const total = zone.dataset[mode === 'quiz' ? 'nQuiz' : 'nTest'];
        const dernier = [...hist].reverse().find((h) => h.mode === mode);
        if (fait) el.textContent = `Reprendre${total ? ` ${fait}/${total}` : ''}`;
        else if (dernier) el.textContent = `${Math.round((dernier.score / dernier.total) * 100)} %`;
      });
    }
  });
}
