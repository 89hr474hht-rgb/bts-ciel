/**
 * Pages temporaires (révision d'un contrôle, champ `jusqua` d'un cours) : le site n'est pas forcément
 * recompilé pile à l'heure. Passé la date de `data-jusqua`, ce script, côté navigateur :
 * - remplace la page de révision par un message (élément marqué `data-page`) ;
 * - masque les autres éléments marqués (liens de l'accueil, bouton de l'entraînement…).
 */
export function expirer() {
  for (const el of document.querySelectorAll<HTMLElement>('[data-jusqua]')) {
    if (Date.now() < Date.parse(el.dataset.jusqua!)) continue;
    if (el.dataset.page === undefined) { el.hidden = true; continue; }
    const main = document.querySelector('main');
    if (!main) continue;
    const p = document.createElement('div');
    p.className = 'tile empty';
    p.append('Cette révision n’est plus en ligne. ');
    const a = document.createElement('a');
    a.className = 'lien';
    a.href = el.dataset.retour!;
    a.textContent = `Voir le chapitre complet : ${el.dataset.retourNom}`;
    p.append(a);
    main.replaceChildren(p);
  }
}

/** « lundi 7 décembre à 23 h », à l'heure de Paris (le site est compilé sur un serveur en UTC). */
export function finRevision(d: Date): string {
  const jour = d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' });
  const parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: 'numeric', minute: '2-digit', hour12: false }).formatToParts(d);
  const h = Number(parts.find((x) => x.type === 'hour')!.value);
  const m = parts.find((x) => x.type === 'minute')!.value;
  return `${jour} à ${h} h${m === '00' ? '' : ' ' + m}`;
}
