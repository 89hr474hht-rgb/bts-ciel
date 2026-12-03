/**
 * Mini-bash en mémoire pour le composant <Terminal bash> : rien n'est exécuté pour de vrai.
 * Gère les droits (r/w/x, umask, setgid, sticky), les comptes, les jokers, les variables,
 * les redirections et les tubes. Les messages imitent ceux de Debian en français.
 */

type Noeud = { t: 'd' | 'f' | 'c' | 'b' | 'l'; m: number; u: string; g: string; d: number; c: string; e: Map<string, Noeud> };
type Puits = { w(s: string): void; tty?: boolean };
type Flux = { t: string; p: number };
type Io = { in: Flux | null; out: Puits; err: Puits };
type C = { c: string; q: boolean };
type Jeton = { m?: string; op?: string; n: number; q?: boolean };
type Liste = { p: Cmd[]; neg: boolean; op: string }[];
type Cmd = {
  k: 's' | 'if' | 'for' | 'forc' | 'while' | 'case' | '{' | '(' | 'f' | '((' | '[['; n: number; r: Jeton[];
  el?: string[]; br?: [Liste, Liste][]; sinon?: Liste; nom?: string; mots?: string[] | null; corps?: Liste | Cmd;
  e?: string[]; cond?: Liste; inv?: boolean; cl?: [string[], Liste][]; t?: Jeton[];
};
type Compte = { uid: number; gid: number; gecos: string; home: string; shell: string; mdp: string };
type Groupe = { gid: number; membres: string[] };
type Tab = { a: boolean; m: Map<string, string> };
type Session = {
  user: string; groupes: string[]; env: Record<string, string>; cwd: string; umask: number;
  /** Variables exportées, en lecture seule, tableaux, fonctions, variables locales masquées */
  exp: string[]; ro: string[]; tab: Record<string, Tab>; fn: Record<string, Cmd>;
  loc: Record<string, { v?: string; t?: Tab; x: boolean }>[]; args: string[]; script?: string; trace?: boolean; sous?: boolean; inter?: boolean;
};
export type Morceau = { t: string; e: boolean };
export type ConfigShell = {
  fs?: Record<string, any>; cwd?: string; user?: string; host?: string;
  droits?: Record<string, string>; comptes?: Record<string, string[]>; sorties?: Record<string, string>;
};

const NOFILE = 'Aucun fichier ou dossier de ce type';
const REFUS = 'Permission non accordée';
const INTERDIT = 'Opération non permise';
const MOIS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const PATH_USER = '/usr/local/bin:/usr/bin:/bin:/usr/local/games:/usr/games';
const PATH_ROOT = '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin';
const INTERNES = 'alias bg break cd continue declare echo eval exit export false fg help history jobs let local printf pwd read readonly return set shift shopt source test true type umask unalias unset . ['.split(' ');
const EXTERNES = 'basename bash cat chmod chgrp chown chsh chfn cp cut date df dirname du echo env false file find getent gpasswd grep groups head hostname id less ln ls lsblk man mkdir more mount mv nano nl passwd printf pwd rev rm rmdir seq sleep sort stat su sudo tac tail tee test touch tr true tty umount uname uniq wc which whoami'.split(' ');
const ADMIN = 'addgroup adduser delgroup deluser groupadd groupdel grpck useradd userdel usermod'.split(' ');
const AIDE: Record<string, string> = {
  cd: 'cd [dossier] : change de dossier de travail (sans argument : le dossier personnel)',
  echo: 'echo [-n] [-e] [arg …] : affiche ses arguments, séparés par un espace',
  pwd: 'pwd : affiche le chemin absolu du dossier de travail',
  type: 'type [-a] [-t] nom : dit si nom est une commande interne, externe ou un alias',
  umask: 'umask [-S] [mode] : affiche ou fixe le masque de création des fichiers',
  history: 'history : affiche les commandes déjà tapées',
  alias: "alias [nom='commande'] : affiche ou crée un alias",
  export: 'export nom[=valeur] : place une variable dans l’environnement',
  exit: 'exit : quitte le shell (revient au compte précédent après su)',
};

class Erreur extends Error { ligne?: number; constructor(m: string, ligne?: number) { super(m); this.ligne = ligne; } }
class Stop extends Error {}
class BesoinClavier extends Error { secret: boolean; constructor(s: boolean) { super(); this.secret = s; } }
class Saut extends Error { type: 'break' | 'continue' | 'return' | 'exit'; n: number; constructor(t: Saut['type'], n: number) { super(); this.type = t; this.n = n; } }
const AFFECT = /^([A-Za-z_]\w*)(?:\[((?:[^\[\]]|\[[^\]]*\])+)\])?(\+?=)([\s\S]*)$/;
const DECL = ['declare', 'local', 'readonly', 'export', 'typeset'];
const neuve = (user: string, groupes: string[], cwd: string, umask: number, env: Record<string, string>): Session => ({ user, groupes, cwd, umask, env: { ...env }, exp: Object.keys(env), ro: [], tab: {}, fn: {}, loc: [], args: [] });
const motsLs = new Intl.Collator('fr', { ignorePunctuation: true });

export class Shell {
  racine: Noeud;
  comptes = new Map<string, Compte>();
  groupes = new Map<string, Groupe>();
  sessions: Session[] = [];
  alias: Record<string, string> = { ls: 'ls --color=auto' };
  historique: string[] = [];
  code = 0;
  host: string;
  sorties: Record<string, string>;
  effacer = false;
  /** Rempli quand une commande attend une ligne au clavier */
  attente: { secret: boolean } | null = null;
  private clavier: string[] = [];
  private pas = 0;
  private ligne = 1;
  private code0 = 0;
  private capturees = false;
  private source = 0;
  private morceaux: Morceau[] = [];
  private profondeur = 0;

  constructor(cfg: ConfigShell) {
    const user = cfg.user ?? 'eleve';
    this.host = cfg.host ?? 'debian';
    this.sorties = cfg.sorties ?? {};
    this.racine = this.noeud('d', 0o755, 'root', 'root');
    const g = (nom: string, gid: number, membres: string[] = []) => this.groupes.set(nom, { gid, membres });
    g('root', 0); g('daemon', 1); g('tty', 5); g('disk', 6); g('cdrom', 24); g('audio', 29); g('sudo', 27); g('www-data', 33); g('shadow', 42); g('users', 100);
    const sys = (nom: string, uid: number, home: string, shell: string, mdp = '*') => this.comptes.set(nom, { uid, gid: uid, gecos: nom, home, shell, mdp });
    sys('root', 0, '/root', '/bin/bash', '$y$j9T$Zk3'); sys('daemon', 1, '/usr/sbin', '/usr/sbin/nologin'); sys('www-data', 33, '/var/www', '/usr/sbin/nologin');
    for (const [chemin, mode] of Object.entries({
      '/dev/pts': 0o755, '/etc/skel': 0o755, '/etc/default': 0o755, '/home': 0o755, '/root': 0o700, '/tmp': 0o1777, '/run': 0o755, '/usr/bin': 0o755, '/usr/sbin': 0o755,
      '/usr/local/bin': 0o755, '/var/log': 0o755, '/var/www': 0o755, '/mnt': 0o755, '/boot': 0o755, '/media': 0o755, '/opt': 0o755,
      '/proc': 0o555, '/srv': 0o755, '/sys': 0o555, '/usr/lib': 0o755, '/usr/lib64': 0o755, '/usr/share/doc': 0o755, '/lost+found': 0o700,
    })) this.creerChemin(chemin).m = mode;
    const mettre = (p: string, c: string, m = 0o644, grp = 'root') => { const n = this.ecrireBrut(p, c); n.m = m; n.g = grp; };
    for (const b of EXTERNES) mettre('/usr/bin/' + b, '\u007fELF', b === 'su' || b === 'sudo' || b === 'passwd' ? 0o4755 : 0o755);
    for (const b of ADMIN) mettre('/usr/sbin/' + b, '\u007fELF', 0o755);
    for (const [lien, cible] of [['bin', 'usr/bin'], ['lib', 'usr/lib'], ['lib64', 'usr/lib64'], ['sbin', 'usr/sbin']]) { const l = this.noeud('l', 0o777, 'root', 'root'); l.c = cible; this.racine.e.set(lien, l); }
    for (const [p, m, grp] of [['/dev/null', 0o666, 'root'], ['/dev/tty', 0o666, 'tty'], ['/dev/pts/0', 0o620, 'tty'], ['/dev/pts/1', 0o620, 'tty']] as const) {
      const n = this.ecrireBrut(p, ''); n.t = 'c'; n.m = m; n.g = grp; if (p.startsWith('/dev/pts')) n.u = user;
    }
    // Le disque de la VM, partitionné comme par l'installateur Debian (« tout dans une seule partition »)
    for (const p of ['sda', 'sda1', 'sda2', 'sda5', 'sr0']) { const n = this.ecrireBrut('/dev/' + p, ''); n.t = 'b'; n.m = 0o660; n.g = p === 'sr0' ? 'cdrom' : 'disk'; }
    mettre('/proc/partitions', 'major minor  #blocks  name\n\n' + DISQUE.map((d) => `${String(d.maj).padStart(4)}  ${String(d.min).padStart(7)} ${String(d.blocs).padStart(10)} ${d.nom}\n`).join(''), 0o444);
    mettre('/etc/hostname', this.host + '\n');
    mettre('/etc/adduser.conf', '# /etc/adduser.conf : réglages de adduser\nDSHELL=/bin/bash\nDHOME=/home\nSKEL=/etc/skel\nFIRST_UID=1000\nLAST_UID=59999\n');
    mettre('/etc/skel/.bashrc', '# ~/.bashrc : lu par bash à chaque terminal\n');
    mettre('/etc/skel/.profile', '# ~/.profile : lu à la connexion\n');
    mettre('/etc/skel/.bash_logout', '# ~/.bash_logout : lu à la déconnexion\n');
    mettre('/var/log/syslog', 'Système démarré\n', 0o640, 'root');
    if (user !== 'root') { this.creerCompte(user); this.groupes.get('sudo')!.membres.push(user); }
    for (const [login, [prim, ...autres]] of Object.entries(cfg.comptes ?? {})) {
      if (this.comptes.has(login)) { for (const x of [prim, ...autres]) this.membre(login, x); continue; }
      if (prim && prim !== login && !this.groupes.has(prim)) this.creerGroupe(prim);
      this.creerCompte(login, prim === login ? undefined : prim);
      for (const x of autres) this.membre(login, x);
    }
    this.majFichiers();
    this.fusion('/', cfg.fs ?? {});
    for (const [p, v] of Object.entries(cfg.droits ?? {})) {
      const n = this.brut(p); if (!n) continue;
      const [oct, qui] = v.split(/\s+/); n.m = parseInt(oct, 8);
      if (qui) { const [u, gr] = qui.split(':'); if (u) n.u = u; if (gr) { n.g = gr; if (!this.groupes.has(gr)) this.creerGroupe(gr); } }
    }
    this.majFichiers();
    const cwd = cfg.cwd ?? (user === 'root' ? '/root' : '/home/' + user);
    this.ouvrir(user, cwd);
  }

  // --- Arborescence ---------------------------------------------------------
  private noeud(t: Noeud['t'], m: number, u: string, g: string, c = ''): Noeud {
    return { t, m, u, g, d: Date.now(), c, e: new Map() };
  }
  private creerChemin(p: string, u = 'root', g = 'root'): Noeud {
    let n = this.racine;
    for (const s of p.split('/').filter(Boolean)) {
      let f = n.e.get(s);
      if (f?.t === 'l') f = this.brut('/' + f.c);
      if (!f) { f = this.noeud('d', 0o755, u, g); n.e.set(s, f); }
      n = f;
    }
    return n;
  }
  private ecrireBrut(p: string, c: string, u = 'root', g = 'root'): Noeud {
    const i = p.lastIndexOf('/');
    const n = this.noeud('f', 0o644, u, g, c);
    this.creerChemin(p.slice(0, i)).e.set(p.slice(i + 1), n);
    return n;
  }
  private brut(p: string): Noeud | undefined {
    let n: Noeud | undefined = this.racine;
    for (const s of p.split('/').filter(Boolean)) { n = n?.e.get(s); if (n?.t === 'l') n = this.brut('/' + n.c); }
    return n;
  }
  private fusion(base: string, o: Record<string, any>) {
    for (const [k, v] of Object.entries(o)) {
      const p = (base === '/' ? '' : base) + '/' + k;
      const m = p.match(/^\/home\/([^/]+)\//);
      const u = m && this.comptes.has(m[1]) ? m[1] : 'root';
      const g = u === 'root' ? 'root' : this.nomGroupe(this.comptes.get(u)!.gid);
      if (typeof v === 'object') { if (!this.brut(p)) this.creerChemin(p, u, g); this.fusion(p, v); }
      else { const n = this.ecrireBrut(p, v, u, g); n.d = new Date(2026, 8, 18, 10, 12).valueOf(); }
    }
  }
  get s() { return this.sessions[this.sessions.length - 1]; }
  private absolu(p: string) {
    const parts: string[] = [];
    for (const x of (p.startsWith('/') ? p : this.s.cwd + '/' + p).split('/')) {
      if (!x || x === '.') continue;
      if (x === '..') parts.pop(); else parts.push(x);
    }
    return '/' + parts.join('/');
  }
  peut(n: Noeud, bit: number): boolean {
    if (this.s.user === 'root') return bit !== 1 || n.t === 'd' || (n.m & 0o111) !== 0;
    const d = n.u === this.s.user ? n.m >> 6 : this.s.groupes.includes(n.g) ? n.m >> 3 : n.m;
    return (d & bit) === bit;
  }
  /** Suit un chemin en vérifiant le droit de traverser chaque dossier. */
  private voir(p: string, suivre = true, prof = 0): { n?: Noeud; parent: Noeud; nom: string; err?: string } {
    const parts = this.absolu(p).split('/').filter(Boolean);
    let n = this.racine, parent = this.racine, nom = '/';
    for (let i = 0; i < parts.length; i++) {
      if (n.t !== 'd') return { parent, nom, err: "N'est pas un dossier" };
      if (!this.peut(n, 1)) return { parent: n, nom: parts[i], err: REFUS };
      parent = n; nom = parts[i];
      const f = n.e.get(nom);
      if (!f) return { parent, nom, err: i < parts.length - 1 ? NOFILE : NOFILE, n: undefined };
      if (f.t === 'l' && (suivre || i < parts.length - 1)) {
        if (prof > 8) return { parent, nom, err: 'Trop de niveaux de liens symboliques' };
        const base = '/' + parts.slice(0, i).join('/');
        const cible = f.c.startsWith('/') ? f.c : base + '/' + f.c;
        return this.voir(cible + '/' + parts.slice(i + 1).join('/'), suivre, prof + 1);
      }
      n = f;
    }
    if (p.length > 1 && p.endsWith('/') && n.t !== 'd') return { parent, nom, err: "N'est pas un dossier" };
    return { n, parent, nom };
  }
  private nouveau(parent: Noeud, t: 'd' | 'f', mode: number, c = ''): Noeud {
    const sg = (parent.m & 0o2000) !== 0;
    const g = sg ? parent.g : this.nomGroupe(this.comptes.get(this.s.user)!.gid);
    return this.noeud(t, mode | (sg && t === 'd' ? 0o2000 : 0), this.s.user, g, c);
  }
  private parentOk(p: string): { parent: Noeud; nom: string; n?: Noeud } {
    const v = this.voir(p);
    if (v.err && v.err !== NOFILE) throw new Erreur(v.err);
    if (v.n) return v;
    // Le parent direct doit exister
    const a = this.absolu(p), dir = a.slice(0, a.lastIndexOf('/')) || '/';
    const d = this.voir(dir);
    if (!d.n) throw new Erreur(d.err ?? NOFILE);
    if (d.n.t !== 'd') throw new Erreur("N'est pas un dossier");
    if (p.endsWith('/')) throw new Erreur(NOFILE);
    return { parent: d.n, nom: a.slice(a.lastIndexOf('/') + 1) };
  }
  private ouvrirLecture(p: string): string {
    const v = this.voir(p);
    if (!v.n) throw new Erreur(v.err!);
    if (v.n.t === 'd') throw new Erreur('est un dossier');
    if (!this.peut(v.n, 4)) throw new Erreur(REFUS);
    return v.n.t === 'c' || v.n.t === 'b' ? '' : v.n.c;
  }
  private ouvrirEcriture(p: string, ajout: boolean): Puits {
    const v = this.parentOk(p);
    let n = v.n;
    if (n) {
      if (n.t === 'd') throw new Erreur('est un dossier');
      if (!this.peut(n, 2)) throw new Erreur(REFUS);
      if (n.t === 'c' || n.t === 'b') return this.absolu(p) === '/dev/null' || n.t === 'b' ? { w() {} } : this.ecran(false);
    } else {
      if (!this.peut(v.parent, 3)) throw new Erreur(REFUS);
      n = this.nouveau(v.parent, 'f', 0o666 & ~this.s.umask);
      v.parent.e.set(v.nom, n);
    }
    const f = n;
    if (!ajout) f.c = '';
    f.d = Date.now();
    return { w(t) { f.c += t; f.d = Date.now(); } };
  }
  private supprimable(parent: Noeud, n: Noeud) {
    if (!this.peut(parent, 3)) return REFUS;
    if (parent.m & 0o1000 && this.s.user !== 'root' && n.u !== this.s.user && parent.u !== this.s.user) return INTERDIT;
    return '';
  }

  // --- Comptes --------------------------------------------------------------
  nomGroupe(gid: number) { for (const [k, v] of this.groupes) if (v.gid === gid) return k; return String(gid); }
  private libre(liste: Iterable<number>, depart = 1000) { const s = new Set(liste); while (s.has(depart)) depart++; return depart; }
  private creerGroupe(nom: string, systeme = false) {
    this.groupes.set(nom, { gid: this.libre([...this.groupes.values()].map((x) => x.gid), systeme ? 101 : 1000), membres: [] });
  }
  private membre(login: string, groupe: string) {
    if (!this.groupes.has(groupe)) this.creerGroupe(groupe);
    const g = this.groupes.get(groupe)!;
    if (!g.membres.includes(login) && this.comptes.get(login)?.gid !== g.gid) g.membres.push(login);
  }
  private creerCompte(login: string, prim?: string, o: { home?: string; shell?: string; sansHome?: boolean; mdp?: string; mode?: number } = {}) {
    if (!prim) { if (!this.groupes.has(login)) this.creerGroupe(login); prim = login; }
    const home = o.home ?? '/home/' + login;
    this.comptes.set(login, { uid: this.libre([...this.comptes.values()].map((x) => x.uid)), gid: this.groupes.get(prim)!.gid, gecos: '', home, shell: o.shell ?? '/bin/bash', mdp: o.mdp ?? '$y$j9T$' + login.slice(0, 3) + 'Xv' });
    if (!o.sansHome) {
      const h = this.creerChemin(home); h.u = login; h.g = prim; h.m = o.mode ?? 0o755;
      for (const [k, f] of this.brut('/etc/skel')?.e ?? []) if (!h.e.has(k)) h.e.set(k, { ...this.noeud('f', f.m, login, prim, f.c) });
    }
  }
  private majFichiers() {
    const poser = (p: string, c: string, m: number, g = 'root') => {
      const n = this.brut(p);
      if (n) n.c = c; else { const x = this.ecrireBrut(p, c); x.m = m; x.g = g; }
    };
    const pw = [...this.comptes];
    poser('/etc/passwd', pw.map(([l, c]) => `${l}:x:${c.uid}:${c.gid}:${c.gecos}:${c.home}:${c.shell}\n`).join(''), 0o644);
    poser('/etc/group', [...this.groupes].map(([n, g]) => `${n}:x:${g.gid}:${g.membres.join(',')}\n`).join(''), 0o644);
    poser('/etc/shadow', pw.map(([l, c]) => `${l}:${c.mdp}:20700:0:99999:7:::\n`).join(''), 0o640, 'shadow');
  }
  groupesDe(login: string): string[] {
    const prim = this.nomGroupe(this.comptes.get(login)!.gid);
    return [prim, ...[...this.groupes].filter(([n, g]) => n !== prim && g.membres.includes(login)).map(([n]) => n)];
  }
  private ouvrir(user: string, cwd: string, env?: Record<string, string>) {
    const c = this.comptes.get(user)!;
    const e = env ?? { HOME: c.home, USER: user, LOGNAME: user, SHELL: c.shell, PATH: user === 'root' ? PATH_ROOT : PATH_USER, LANG: 'fr_FR.UTF-8', PWD: cwd, TERM: 'xterm-256color', HOSTNAME: this.host };
    this.sessions.push({ ...neuve(user, this.groupesDe(user), cwd, user === 'root' ? 0o022 : 0o002, e), inter: true });
  }
  get invite() {
    const h = this.s.env.HOME ?? '';
    const c = this.s.cwd === h ? '~' : h && h !== '/' && this.s.cwd.startsWith(h + '/') ? '~' + this.s.cwd.slice(h.length) : this.s.cwd;
    return `${this.s.user}@${this.host}:${c}${this.s.user === 'root' ? '#' : '$'}`;
  }

  // --- Exécution d'une ligne -------------------------------------------------
  private ecran(e: boolean): Puits {
    return { tty: true, w: (t) => {
      const d = this.morceaux[this.morceaux.length - 1];
      if (d && d.e === e) d.t += t; else this.morceaux.push({ t, e });
    } };
  }
  /**
   * Exécute une ligne (ou un script entier). `saisie` = lignes déjà tapées au clavier ;
   * s'il en manque, `attente` est rempli et la commande est à relancer avec une ligne de plus.
   */
  exec(ligne: string, saisie: string[] = []): Morceau[] {
    const avant = structuredClone([this.racine, this.comptes, this.groupes, this.sessions, this.alias, this.historique, this.code] as const);
    this.morceaux = []; this.effacer = false; this.profondeur = 0; this.pas = 0; this.attente = null; this.rate = false;
    this.clavier = [...saisie];
    let l = ligne.trim();
    if (!l) return [];
    const ex = this.histo(l);
    if (ex === null) { this.morceaux.push({ t: 'bash: événement introuvable\n', e: true }); return this.morceaux; }
    if (ex !== l) { l = ex; this.ecran(false).w(l + '\n'); }
    this.historique.push(l);
    if (this.sorties[l] !== undefined) { this.ecran(false).w(this.sorties[l].replace(/\n?$/, '\n')); this.code = 0; return this.morceaux; }
    try { this.lancer(l, { in: null, out: this.ecran(false), err: this.ecran(true) }); } catch (e) {
      if (e instanceof BesoinClavier) {
        this.attente = { secret: e.secret };
        [this.racine, this.comptes, this.groupes, this.sessions, this.alias, this.historique, this.code] = avant as any;
      } else if (e instanceof Stop) { this.ecran(true).w('^C (arrêté par le simulateur : boucle sans fin ?)\n'); this.code = 130; while (this.sessions.length > 1 && !this.s.inter) this.sessions.pop(); } else if (e instanceof Saut) this.code = e.n;
      else throw e;
    }
    return this.morceaux;
  }
  private histo(l: string): string | null {
    let r = '', q = '';
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (c === '\\' && q !== "'") { r += c + (l[++i] ?? ''); continue; }
      if (c === "'" && q !== '"') q = q ? '' : "'";
      else if (c === '"' && q !== "'") q = q ? '' : '"';
      if (c === '!' && q !== "'" && l[i - 1] !== '[' && l[i - 1] !== '{') {
        if (l[i + 1] === '!') { const p = this.historique[this.historique.length - 1]; if (!p) return null; r += p; i++; continue; }
        const m = l.slice(i + 1).match(/^\d+/);
        if (m) { const p = this.historique[+m[0] - 1]; if (!p) return null; r += p; i += m[0].length; continue; }
      }
      r += c;
    }
    return r;
  }
  get pre() { return this.s.script ? `${this.s.script}: ligne ${this.ligne}` : 'bash'; }
  private lancer(texte: string, io: Io) {
    if (++this.profondeur > 60) { this.profondeur--; throw new Stop(); }
    try {
      const p = new Analyse(decouper(texte));
      const l = p.liste([]);
      if (p.i < p.j.length) throw new Erreur(`erreur de syntaxe près du symbole inattendu « ${p.j[p.i].m ?? p.j[p.i].op} »`);
      this.liste(l, io);
    } catch (e) {
      if (!(e instanceof Erreur)) throw e;
      if (e.ligne) this.ligne = e.ligne;
      io.err.w(`${this.pre}: ${e.message}\n`); this.code = 2;
    } finally { this.profondeur--; }
  }
  private liste(l: Liste, io: Io) {
    let sauter = false;
    for (const x of l) {
      if (!sauter) {
        if (++this.pas > 30000) throw new Stop();
        this.tube(x.p, io);
        if (x.neg) this.code = this.code ? 0 : 1;
      }
      sauter = x.op === '&&' ? this.code !== 0 : x.op === '||' ? this.code === 0 : false;
    }
  }
  private sousShell(f: () => void) {
    const n = this.sessions.length;
    this.sessions.push({ ...structuredClone(this.s), sous: true });
    try { f(); } catch (e) { if (!(e instanceof Saut) || e.type !== 'exit') throw e; this.code = e.n; } finally { this.sessions.length = n; }
  }
  private tube(cmds: Cmd[], io: Io) {
    if (cmds.length === 1) return this.une(cmds[0], io);
    let entree: Flux | null = io.in;
    cmds.forEach((c, i) => {
      let tampon = '';
      const out = i === cmds.length - 1 ? io.out : { w: (s: string) => { tampon += s; } };
      this.sousShell(() => this.une(c, { in: entree, out, err: io.err }));
      entree = { t: tampon, p: 0 };
    });
  }
  /** Applique les redirections ; renvoie null (message affiché) si une cible est refusée. */
  private rediriger(redirs: Jeton[], io: Io): Io | null {
    const fd: Io = { ...io };
    try {
      for (const r of redirs) {
        const op = r.op!;
        if (op === '<<') { fd.in = { t: r.q ? r.m! : this.champs('"' + r.m!.replace(/(^|[^\\])"/g, '$1\\"').replace(/(^|[^\\])"/g, '$1\\"') + '"', false).map((f) => f.map((x) => x.c).join('')).join(''), p: 0 }; continue; }
        const cibles = this.developper(r.m!);
        if (op === '<<<') { fd.in = { t: this.developper(r.m!, false).join(' ') + '\n', p: 0 }; continue; }
        if (cibles.length !== 1) throw new Erreur(`${r.m}: redirection ambiguë`);
        const cible = cibles[0];
        const chemin = (f: () => void) => { try { f(); } catch (e) { if (e instanceof Erreur) throw new Erreur(`${cible}: ${e.message}`); throw e; } };
        const num = op.match(/^\d/)?.[0];
        if (op.endsWith('<')) chemin(() => { fd.in = { t: this.ouvrirLecture(cible), p: 0 }; });
        else if (op === '&>' || op === '&>>') chemin(() => { fd.out = fd.err = this.ouvrirEcriture(cible, op === '&>>'); });
        else if (op.endsWith('>&')) {
          if (cible === '1') { if (num === '2') fd.err = fd.out; } else if (cible === '2') { if (num !== '2') fd.out = fd.err; } else if (/^\d+$/.test(cible)) throw new Erreur(`${cible}: mauvais descripteur de fichier`);
          else chemin(() => { fd.out = fd.err = this.ouvrirEcriture(cible, false); });
        } else chemin(() => {
          const p = this.ouvrirEcriture(cible, op.endsWith('>>'));
          if (num === '2') fd.err = p; else if (!num || num === '1') fd.out = p;
        });
      }
      return fd;
    } catch (e) {
      if (!(e instanceof Erreur)) throw e;
      io.err.w(`${this.pre}: ${e.message}\n`); this.code = 1; return null;
    }
  }
  private une(c: Cmd, io: Io) {
    if (c.k === 's') return this.simple(c, io);
    const fd = c.r.length ? this.rediriger(c.r, io) : io;
    if (!fd) return;
    const boucle = (corps: () => void): boolean => {
      if (++this.pas > 30000) throw new Stop();
      try { corps(); return true; } catch (e) {
        if (!(e instanceof Saut) || (e.type !== 'break' && e.type !== 'continue')) throw e;
        if (e.n > 1) throw new Saut(e.type, e.n - 1);
        this.code = 0;
        return e.type === 'continue';
      }
    };
    try {
      switch (c.k) {
        case 'f': this.s.fn[c.nom!] = c.corps as Cmd; this.code = 0; return;
        case '{': return this.liste(c.corps as Liste, fd);
        case '(': return this.sousShell(() => this.liste(c.corps as Liste, fd));
        case '((': { this.ligne = c.n; const v = this.calculer(c.e![0]); this.tracer(`(( ${c.e![0].trim()} ))`, fd); this.code = v ? 0 : 1; return; }
        case '[[': this.ligne = c.n; this.tracer('[[ ' + c.t!.map((x) => (x.m !== undefined ? this.developper(x.m, false).join(' ') || "''" : x.op)).join(' ') + ' ]]', fd); this.code = this.condition(c.t!) ? 0 : 1; return;
        case 'if':
          for (const [cond, corps] of c.br!) { this.liste(cond, fd); if (this.code === 0) return this.liste(corps, fd); }
          this.code = 0;
          if (c.sinon) this.liste(c.sinon, fd);
          return;
        case 'for': {
          const vals = c.mots ? c.mots.flatMap((m) => this.developper(m)) : [...this.s.args];
          this.code = 0;
          for (const v of vals) if (!boucle(() => { this.poser(c.nom!, v); this.liste(c.corps as Liste, fd); })) break;
          return;
        }
        case 'forc': {
          const [a, b, d] = c.e!;
          if (a.trim()) this.calculer(a);
          while (!b.trim() || this.calculer(b)) { if (!boucle(() => this.liste(c.corps as Liste, fd))) break; if (d.trim()) this.calculer(d); }
          return;
        }
        case 'while': {
          let dernier = 0;
          for (;;) {
            this.liste(c.cond!, fd);
            if ((this.code === 0) === Boolean(c.inv)) break;
            if (!boucle(() => this.liste(c.corps as Liste, fd))) break;
            dernier = this.code;
          }
          this.code = dernier;
          return;
        }
        case 'case': {
          const v = this.developper(c.nom!, false).join(' ');
          this.code = 0;
          for (const [motifs, corps] of c.cl!) if (motifs.some((m) => this.motif(this.motifMot(m), false).test(v))) return this.liste(corps, fd);
          return;
        }
      }
    } catch (e) {
      if (!(e instanceof Erreur)) throw e;
      io.err.w(`${this.pre}: ${e.message}\n`); this.code = 1;
    }
  }
  private tracer(t: string, io: Io) { if (this.s.trace) io.err.w('+ ' + t + '\n'); }
  private simple(c: Cmd, io: Io) {
    this.ligne = c.n;
    let el = c.el!;
    if (el.length && this.alias[el[0]] && this.s.inter) el = [...decouper(this.alias[el[0]]).map((j) => j.m!), ...el.slice(1)];
    const fd = c.r.length ? this.rediriger(c.r, io) : io;
    if (!fd) return;
    try {
      const affect: string[] = [], mots: string[] = [];
      let decl = false;
      this.code0 = this.code;
      let sub = false;
      for (const m of el) {
        if (!mots.length && AFFECT.test(m)) { affect.push(m); continue; }
        if (decl && AFFECT.test(m)) { this.declarer(mots, m, io); sub = true; continue; }
        if (decl && !m.startsWith('-')) { this.declarer(mots, this.developper(m, false).join(''), io); sub = true; continue; }
        mots.push(...this.developper(m));
        if (mots.length && DECL.includes(mots[0])) decl = true;
      }
      if (!mots.length) {
        this.capturees = false;
        this.code = 0;
        for (const a of affect) { this.affecter(a); if (this.s.trace) { const m = a.match(AFFECT)!; this.tracer(m[1] + '=' + (m[4].startsWith('(') ? m[4] : qx(this.variable(m[1]), true)), fd); } }
        if (!this.capturees) this.code = 0;
        return;
      }
      this.tracer(mots.map((x) => qx(x)).join(' '), fd);
      if (decl && sub) { this.code = 0; return; }
      if (affect.length) {
        const noms = affect.map((a) => a.match(AFFECT)![1]), ses = this.s;
        const sauve = noms.map((n) => [n, ses.env[n], ses.exp.includes(n)] as const);
        for (const a of affect) this.affecter(a);
        for (const n of noms) if (!ses.exp.includes(n)) ses.exp.push(n);
        try { this.code = this.commande(mots, fd); } finally {
          for (const [n, v, x] of sauve) { if (v === undefined) delete ses.env[n]; else ses.env[n] = v; if (!x) ses.exp = ses.exp.filter((k) => k !== n); }
        }
        return;
      }
      this.code = this.commande(mots, fd);
    } catch (e) {
      if (!(e instanceof Erreur)) throw e;
      io.err.w(`${this.pre}: ${e.message}\n`); this.code = 1;
    }
  }

  // --- Variables --------------------------------------------------------------
  private poser(nom: string, v: string) {
    if (this.s.ro.includes(nom)) throw new Erreur(`${nom} : variable en lecture seule`);
    const t = this.s.tab[nom];
    if (t) t.m.set('0', v); else this.s.env[nom] = v;
  }
  private affecter(brut: string) {
    const [, nom, idx, op, val] = brut.match(AFFECT)!;
    if (this.s.ro.includes(nom)) throw new Erreur(`${nom} : variable en lecture seule`);
    if (val.startsWith('(') && idx === undefined) {
      const assoc = Boolean(this.s.tab[nom]?.a);
      const t = { a: assoc, m: op === '+=' && this.s.tab[nom] ? this.s.tab[nom].m : new Map<string, string>() };
      if (op === '+=' && !this.s.tab[nom] && this.s.env[nom] !== undefined) t.m.set('0', this.s.env[nom]);
      let n = Math.max(-1, ...[...t.m.keys()].map(Number).filter((x) => !Number.isNaN(x))) + 1;
      for (const j of decouper(val.slice(1, -1))) {
        if (j.op === '\n') continue;
        if (j.op) throw new Erreur(`erreur de syntaxe près du symbole inattendu « ${j.op} »`);
        const k = j.m!.match(/^\[([^\]]+)\]=([\s\S]*)$/);
        if (k) { const cle = assoc ? this.developper(k[1], false).join('') : String(this.calculer(k[1])); t.m.set(cle, this.developper(k[2], false).join('')); if (!assoc) n = +cle + 1; } else for (const v of this.developper(j.m!)) t.m.set(String(n++), v);
      }
      this.s.tab[nom] = t; delete this.s.env[nom];
      return;
    }
    const v = this.developper(val, false).join('');
    if (idx !== undefined) {
      if (!this.s.tab[nom]) { this.s.tab[nom] = { a: false, m: new Map() }; if (this.s.env[nom] !== undefined) { this.s.tab[nom].m.set('0', this.s.env[nom]); delete this.s.env[nom]; } }
      const t = this.s.tab[nom];
      const cle = t.a ? this.developper(idx, false).join('') : String(this.calculer(idx));
      t.m.set(cle, (op === '+=' ? t.m.get(cle) ?? '' : '') + v);
      return;
    }
    this.poser(nom, (op === '+=' ? this.variable(nom) : '') + v);
  }
  private declarer(mots: string[], x: string, io: Io) {
    const opt = mots.slice(1).join(''), m = x.match(AFFECT), nom = m ? m[1] : x;
    if (!/^[A-Za-z_]\w*$/.test(nom)) { io.err.w(`${this.pre}: ${mots[0]}: « ${x} » : identifiant non valable\n`); return; }
    if (mots[0] === 'local') {
      if (!this.s.loc.length) { io.err.w(`${this.pre}: local: utilisable seulement dans une fonction\n`); return; }
      const f = this.s.loc[this.s.loc.length - 1];
      if (!(nom in f)) f[nom] = { v: this.s.env[nom], t: this.s.tab[nom], x: this.s.exp.includes(nom) };
      delete this.s.env[nom]; delete this.s.tab[nom];
    }
    if (opt.includes('A')) this.s.tab[nom] = this.s.tab[nom]?.a ? this.s.tab[nom] : { a: true, m: new Map() };
    else if (opt.includes('a') && !this.s.tab[nom]) this.s.tab[nom] = { a: false, m: new Map() };
    if (m) this.affecter(x);
    if ((mots[0] === 'export' || opt.includes('x')) && !this.s.exp.includes(nom)) this.s.exp.push(nom);
    if (mots[0] === 'readonly' || (opt.includes('r') && mots[0] !== 'export')) this.s.ro.push(nom);
    if (opt.includes('p')) io.out.w(this.s.env[nom] !== undefined ? `declare -- ${nom}="${this.s.env[nom]}"\n` : '');
  }
  private elements(nom: string): string[] {
    if (nom === '@' || nom === '*') return [...this.s.args];
    const t = this.s.tab[nom];
    if (!t) return this.s.env[nom] !== undefined ? [this.s.env[nom]] : [];
    return this.cles(nom).map((k) => t.m.get(k)!);
  }
  private cles(nom: string): string[] {
    const t = this.s.tab[nom];
    if (!t) return this.s.env[nom] !== undefined ? ['0'] : [];
    return t.a ? [...t.m.keys()] : [...t.m.keys()].sort((a, b) => +a - +b);
  }
  private variable(nom: string): string {
    if (nom === '?') return String(this.code);
    if (nom === '$') return '4242';
    if (nom === '#') return String(this.s.args.length);
    if (nom === '0') return this.s.script ?? 'bash';
    if (nom === '@' || nom === '*') return this.s.args.join(' ');
    if (/^\d+$/.test(nom)) return this.s.args[+nom - 1] ?? '';
    if (nom === 'UID' || nom === 'EUID') return String(this.comptes.get(this.s.user)!.uid);
    if (nom === 'PWD') return this.s.cwd;
    if (nom === 'RANDOM') return String(Math.floor(Math.random() * 32768));
    if (nom === 'BASH_VERSION') return '5.2.37(1)-release';
    if (this.s.tab[nom]) return this.s.tab[nom].m.get('0') ?? '';
    return this.s.env[nom] ?? '';
  }
  /** Contenu d'un ${…} : une valeur, ou une liste pour @ et *. */
  private parametre(corps: string): { v: string; l?: string[]; at?: boolean } {
    if (corps === '#') return { v: this.variable('#') };
    let long = false, ind = false, c = corps;
    if (c[0] === '#' && c.length > 1) { long = true; c = c.slice(1); } else if (c[0] === '!' && c.length > 1) { ind = true; c = c.slice(1); }
    const m = c.match(/^([A-Za-z_]\w*|\d+|[@*#?$!])/);
    if (!m) throw new Erreur(`\${${corps}} : mauvaise substitution`);
    let nom = m[1], reste = c.slice(nom.length), idx: string | undefined;
    if (reste[0] === '[') { const f = fermant(reste, 0, '[', ']'); idx = reste.slice(1, f); reste = reste.slice(f + 1); }
    let liste: string[] | undefined, at = false;
    if (idx === '@' || idx === '*' || nom === '@' || nom === '*') {
      at = idx ? idx === '@' : nom === '@';
      if (ind) return { v: this.cles(nom).join(' '), l: this.cles(nom), at };
      liste = this.elements(nom);
      if (long) return { v: String(liste.length) };
    }
    if (ind && !liste) { nom = this.variable(nom); if (!nom) return { v: '' }; }
    let v = liste ? liste.join(' ') : idx !== undefined
      ? (() => { const t = this.s.tab[nom]; if (!t) return String(this.calculer(idx!)) === '0' ? this.variable(nom) : ''; if (t.a) return t.m.get(this.developper(idx!, false).join('')) ?? ''; let k = this.calculer(idx!); if (k < 0) k += Math.max(-1, ...[...t.m.keys()].map(Number)) + 1; return t.m.get(String(k)) ?? ''; })()
      : this.variable(nom);
    if (long) return { v: String([...v].length) };
    if (!reste) return { v, l: liste, at };
    const sub = (s: string) => this.developper(s, false).join('');
    const defini = liste ? liste.length > 0 : this.s.env[nom] !== undefined || this.s.tab[nom] !== undefined || /^\d+$/.test(nom) && +nom <= this.s.args.length || v !== '';
    let x: RegExpMatchArray | null;
    if ((x = reste.match(/^(:?)([-=+?])([\s\S]*)$/))) {
      const vide = x[1] ? v === '' : !defini;
      if (x[2] === '-') return vide ? { v: sub(x[3]) } : { v, l: liste, at };
      if (x[2] === '=') { if (vide) { const d = sub(x[3]); this.poser(nom, d); return { v: d }; } return { v }; }
      if (x[2] === '+') return { v: vide ? '' : sub(x[3]) };
      if (vide) throw new Erreur(`${nom} : ${sub(x[3]) || 'paramètre vide ou non défini'}`);
      return { v };
    }
    if ((x = reste.match(/^:([^:]*)(?::([\s\S]*))?$/))) {
      let o = this.calculer(x[1] || '0'); const n = x[2] !== undefined ? this.calculer(x[2]) : undefined;
      const couper = <T>(t: T[]) => { if (o < 0) o = Math.max(0, t.length + o); return n === undefined ? t.slice(o) : n < 0 ? t.slice(o, t.length + n) : t.slice(o, o + n); };
      if (liste) { if (nom === '@' || nom === '*') liste = o > 0 ? couper(['', ...liste]).filter(() => true) : couper(liste); else liste = couper(liste); return { v: liste.join(' '), l: liste, at }; }
      return { v: couper([...v]).join('') };
    }
    const re = (p: string, f: string, pre: string, suf: string) => new RegExp(pre + this.motif(this.motifMot(p), false).source.slice(1, -1) + suf, f);
    let f: ((s: string) => string) | null = null;
    if ((x = reste.match(/^(##?)([\s\S]*)$/))) { const r = re(x[2], 'su', '^(?:', ')'); f = (s) => { const cs = [...s]; const ord = x![1] === '##' ? [...cs.keys(), cs.length].reverse() : [...cs.keys(), cs.length]; const plein = new RegExp(r.source + '$', 'su'); for (const k of ord) if (plein.test(cs.slice(0, k).join(''))) return cs.slice(k).join(''); return s; }; }
    else if ((x = reste.match(/^(%%?)([\s\S]*)$/))) { const plein = re(x[2], 'su', '^(?:', ')$'); f = (s) => { const cs = [...s]; const ord = x![1] === '%%' ? [...cs.keys(), cs.length] : [...cs.keys(), cs.length].reverse(); for (const k of ord) if (plein.test(cs.slice(k).join(''))) return cs.slice(0, k).join(''); return s; }; }
    else if ((x = reste.match(/^(\/\/?)((?:\\.|[^/])*)(?:\/([\s\S]*))?$/))) { const r = re(x[2], x[1] === '//' ? 'gsu' : 'su', '(?:', ')'), rep = sub(x[3] ?? ''); f = (s) => s.replace(r, () => rep); }
    else if (reste === '^^') f = (s) => s.toUpperCase();
    else if (reste === ',,') f = (s) => s.toLowerCase();
    else if (reste === '^') f = (s) => s.slice(0, 1).toUpperCase() + s.slice(1);
    else if (reste === ',') f = (s) => s.slice(0, 1).toLowerCase() + s.slice(1);
    if (!f) throw new Erreur(`\${${corps}} : mauvaise substitution`);
    if (liste) { liste = liste.map(f); return { v: liste.join(' '), l: liste, at }; }
    return { v: f(v) };
  }
  private capture(cmd: string): string {
    let t = '';
    this.sousShell(() => this.lancer(cmd, { in: null, out: { w: (s) => { t += s; } }, err: this.ecran(true) }));
    this.capturees = true;
    return t.replace(/\n+$/, '');
  }
  /** Calcul entier de (( )) et $(( )), avec affectations. */
  private calculer(expr: string): number {
    const e = this.champs(expr, false).map((f) => f.map((x) => x.c).join('')).join('');
    const t = e.match(/\d+#\w+|0[xX][\da-fA-F]+|\d+|[A-Za-z_]\w*|\*\*|<<=|>>=|\+\+|--|[-+*/%&|^<>=!]=|&&|\|\||<<|>>|[-+*/%()<>!~&|^?:=,[\]]|\S/g) ?? [];
    if (!t.length) return 0;
    let i = 0;
    const faux = () => new Erreur(`((: ${expr.trim()} : erreur de syntaxe dans l'expression (symbole « ${t[i] ?? ''} »)`);
    type Ref = { nom: string; idx?: string };
    const lire = (r: Ref): number => {
      const s = r.idx !== undefined ? this.s.tab[r.nom]?.m.get(r.idx) ?? '' : this.variable(r.nom);
      if (/^-?\d+$/.test(s.trim())) return parseInt(s, 10);
      if (!s.trim()) return 0;
      return this.calculer(s);
    };
    const ecrire = (r: Ref, v: number) => { if (r.idx !== undefined) { (this.s.tab[r.nom] ??= { a: false, m: new Map() }).m.set(r.idx, String(v)); } else this.poser(r.nom, String(v)); return v; };
    const prim = (): number => {
      const c = t[i++];
      if (c === undefined) throw faux();
      if (c === '(') { const v = virg(); if (t[i++] !== ')') throw faux(); return v; }
      if (c === '-') return -prim(); if (c === '+') return prim(); if (c === '!') return prim() ? 0 : 1; if (c === '~') return ~prim();
      if (c === '++' || c === '--') { const r = ref(t[i++]); return ecrire(r, lire(r) + (c === '++' ? 1 : -1)); }
      if (/^\d+#/.test(c)) { const [b, n] = c.split('#'); return parseInt(n, +b); }
      if (/^0[xX]/.test(c)) return parseInt(c, 16);
      if (/^0\d/.test(c)) { if (/[89]/.test(c)) throw new Erreur(`${c} : valeur trop grande pour la base (le zéro devant veut dire octal)`); return parseInt(c, 8); }
      if (/^\d/.test(c)) return parseInt(c, 10);
      if (/^[A-Za-z_]/.test(c)) {
        const r = ref(c), o = t[i];
        if (o === '++' || o === '--') { i++; const v = lire(r); ecrire(r, v + (o === '++' ? 1 : -1)); return v; }
        if (o === '=') { i++; return ecrire(r, tern()); }
        if (/^([-+*/%&|^]|<<|>>)=$/.test(o ?? '')) { i++; const w = tern(); return ecrire(r, bin(o.slice(0, -1), lire(r), w)); }
        return lire(r);
      }
      i--; throw faux();
    };
    const ref = (nom: string): Ref => { if (t[i] !== '[') return { nom }; i++; const d = i; let n = 1; while (i < t.length && n) { if (t[i] === '[') n++; if (t[i] === ']') n--; i++; } const b = t.slice(d, i - 1).join(''); return { nom, idx: this.s.tab[nom]?.a ? b : String(this.calculer(b)) }; };
    const bin = (o: string, a: number, b: number): number => {
      switch (o) {
        case '+': return a + b; case '-': return a - b; case '*': return a * b;
        case '/': case '%': if (!b) throw new Erreur(`${expr.trim()} : division par 0 (symbole erroné : « ${t[i - 1]} »)`); return o === '/' ? Math.trunc(a / b) : a % b;
        case '**': return a ** b; case '<<': return a << b; case '>>': return a >> b;
        case '<': return +(a < b); case '>': return +(a > b); case '<=': return +(a <= b); case '>=': return +(a >= b); case '==': return +(a === b); case '!=': return +(a !== b);
        case '&': return a & b; case '^': return a ^ b; case '|': return a | b; case '&&': return +(Boolean(a) && Boolean(b)); default: return +(Boolean(a) || Boolean(b));
      }
    };
    const NIV = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%'], ['**']];
    const niv = (k: number): number => { if (k === NIV.length) return prim(); let v = niv(k + 1); while (NIV[k].includes(t[i])) { const o = t[i++]; v = bin(o, v, o === '**' ? niv(k) : niv(k + 1)); } return v; };
    const tern = (): number => { const v = niv(0); if (t[i] !== '?') return v; i++; const a = tern(); if (t[i++] !== ':') throw faux(); const b = tern(); return v ? a : b; };
    const virg = (): number => { let v = tern(); while (t[i] === ',') { i++; v = tern(); } return v; };
    const r = virg();
    if (i < t.length) throw faux();
    return r;
  }
  /** Évalue le contenu de [[ … ]]. */
  private condition(t: Jeton[]): boolean {
    let i = 0;
    const mot = (j?: Jeton) => { if (!j || j.m === undefined) throw new Erreur('erreur de syntaxe dans la condition [[ ]]'); return this.developper(j.m, false).join(' '); };
    const ou = (): boolean => { let v = et(); while (t[i]?.op === '||') { i++; const w = et(); v = v || w; } return v; };
    const et = (): boolean => { let v = non(); while (t[i]?.op === '&&') { i++; const w = non(); v = v && w; } return v; };
    const non = (): boolean => { if (t[i]?.m === '!') { i++; return !non(); } if (t[i]?.op === '(') { i++; const v = ou(); if (t[i++]?.op !== ')') throw new Erreur('erreur de syntaxe dans la condition [[ ]]'); return v; } return prim(); };
    const prim = (): boolean => {
      const a = t[i++];
      if (a?.m && /^-[a-zA-Z]$/.test(a.m) && t[i]?.m !== undefined && !/^(==?|!=|=~|-[a-z]{2})$/.test(t[i].m!)) return this.unaire(a.m, mot(t[i++]));
      const g = mot(a), o = t[i];
      if (o?.op === '<' || o?.op === '>') { i++; const d = mot(t[i++]); return o.op === '<' ? g < d : g > d; }
      if (o?.m && /^(==?|!=|=~|-(eq|ne|lt|le|gt|ge|nt|ot))$/.test(o.m)) {
        i++;
        const b = t[i++];
        if (!b || b.m === undefined) throw new Erreur('erreur de syntaxe dans la condition [[ ]]');
        if (o.m === '=~') { const r = g.match(new RegExp(bre(this.motifMot(b.m, true), true), 'u')); this.s.tab.BASH_REMATCH = { a: false, m: new Map((r ?? []).map((x, k) => [String(k), x ?? ''])) }; return Boolean(r); }
        if (o.m === '==' || o.m === '=') return this.motif(this.motifMot(b.m), false).test(g);
        if (o.m === '!=') return !this.motif(this.motifMot(b.m), false).test(g);
        return this.binaire(g, o.m, mot(b));
      }
      if (o && o.op !== '&&' && o.op !== '||' && o.op !== ')') throw new Erreur(`erreur de syntaxe dans l'expression conditionnelle : opérateur binaire attendu près de « ${o.m ?? o.op} »`);
      return g !== '';
    };
    const r = ou();
    if (i < t.length) throw new Erreur(`erreur de syntaxe dans l'expression conditionnelle près de « ${t[i].m ?? t[i].op} »`);
    return r;
  }
  private unaire(o: string, y: string): boolean {
    if (o === '-z') return y === ''; if (o === '-n') return y !== '';
    if (o === '-v') return this.s.env[y] !== undefined || this.s.tab[y] !== undefined;
    const n = y ? this.voir(y).n : undefined;
    if (o === '-L' || o === '-h') return this.voir(y, false).n?.t === 'l';
    return { '-e': Boolean(n), '-a': Boolean(n), '-f': n?.t === 'f', '-d': n?.t === 'd', '-c': n?.t === 'c', '-b': n?.t === 'b', '-r': Boolean(n && this.peut(n, 4)), '-w': Boolean(n && this.peut(n, 2)), '-x': Boolean(n && this.peut(n, 1)), '-s': Boolean(n && (n.t === 'd' || n.c)), '-u': Boolean(n && n.m & 0o4000), '-g': Boolean(n && n.m & 0o2000), '-k': Boolean(n && n.m & 0o1000), '-O': n?.u === this.s.user }[o] ?? false;
  }
  private binaire(x: string, o: string, z: string): boolean {
    if (o === '=' || o === '==') return x === z; if (o === '!=') return x !== z; if (o === '<') return x < z; if (o === '>') return x > z;
    if (o === '-nt' || o === '-ot') { const a = this.voir(x).n?.d ?? 0, b = this.voir(z).n?.d ?? 0; return o === '-nt' ? a > b : a < b; }
    const [a, b] = [x, z].map((s) => { if (!/^\s*-?\d+\s*$/.test(s)) { if (/^[A-Za-z_]\w*$/.test(s)) return this.calculer(s); throw new Erreur(`${s} : nombre entier attendu comme expression`); } return +s; });
    return ({ '-eq': a === b, '-ne': a !== b, '-lt': a < b, '-le': a <= b, '-gt': a > b, '-ge': a >= b } as Record<string, boolean>)[o] ?? false;
  }

  // --- Développement des mots -------------------------------------------------
  private accolades(m: string): string[] {
    let q = '';
    for (let i = 0; i < m.length; i++) {
      const c = m[i];
      if (c === '\\') { i++; continue; }
      if (q) { if (c === q) q = ''; continue; }
      if (c === "'" || c === '"') { q = c; continue; }
      if (c === '$' && (m[i + 1] === '{' || m[i + 1] === '(')) { const f = fermant(m, i + 1, m[i + 1], m[i + 1] === '{' ? '}' : ')'); if (f < 0) return [m]; i = f; continue; }
      if (c !== '{') continue;
      let n = 1, f = i + 1, qq = ''; const virg: number[] = [];
      for (; f < m.length && n; f++) { const d = m[f]; if (d === '\\') { f++; continue; } if (qq) { if (d === qq) qq = ''; continue; } if (d === "'" || d === '"') { qq = d; continue; } if (d === '{') n++; else if (d === '}') n--; else if (d === ',' && n === 1) virg.push(f); }
      if (n) return [m];
      const av = m.slice(0, i), ap = m.slice(f), corps = m.slice(i + 1, f - 1);
      const seq = corps.match(/^(-?\d+|[a-zA-Z])\.\.(-?\d+|[a-zA-Z])(?:\.\.(-?\d+))?$/);
      let choix: string[] | null = null;
      if (virg.length) { choix = []; let d = i + 1; for (const v of [...virg, f - 1]) { choix.push(m.slice(d, v)); d = v + 1; } } else if (seq && /\d/.test(seq[1]) === /\d/.test(seq[2])) {
        const num = /\d/.test(seq[1]);
        const a = num ? +seq[1] : seq[1].charCodeAt(0), b = num ? +seq[2] : seq[2].charCodeAt(0), pas = Math.abs(+(seq[3] ?? 1)) || 1;
        choix = Array.from({ length: Math.min(2000, Math.floor(Math.abs(b - a) / pas) + 1) }, (_, k) => { const x = a <= b ? a + k * pas : a - k * pas; return num ? String(x) : String.fromCharCode(x); });
        if (num && /^-?0\d/.test(seq[1])) choix = choix.map((x) => x.padStart(seq[1].length, '0'));
      }
      if (!choix) { if (corps === '') i = f - 1; continue; }
      return choix.flatMap((x) => this.accolades(av + x + ap));
    }
    return [m];
  }
  /** Tilde, variables, substitutions, découpage en champs (avec l'information « protégé »). */
  private champs(m: string, decouperMots: boolean, assign = false): C[][] {
    const champs: C[][] = [[]]; let q = '', ouvert = false;
    const dernier = () => champs[champs.length - 1];
    const ajouter = (txt: string, cite: boolean) => { for (const c of txt) dernier().push({ c, q: cite }); };
    const couper = () => { if (dernier().length || ouvert) champs.push([]); ouvert = false; };
    const ifs = this.s.env.IFS ?? ' \t\n';
    const inserer = (v: string) => {
      if (q === '"' || !decouperMots) { ajouter(v, true); return; }
      for (const c of v) { if (ifs.includes(c)) { if (!/\s/.test(c) && !dernier().length) ouvert = true; couper(); } else ajouter(c, false); }
    };
    const insererParam = (p: { v: string; l?: string[]; at?: boolean }) => {
      if (!p.l) return inserer(p.v);
      if (q === '"' && p.at && decouperMots) {
        if (!p.l.length) { if (!dernier().length) annule = true; return; }
        p.l.forEach((x, k) => { if (k) champs.push([]); ajouter(x, true); ouvert = true; });
        return;
      }
      if (q === '"' || !decouperMots) return ajouter(p.l.join(p.at ? ' ' : ifs.slice(0, 1)), true);
      p.l.forEach((x, k) => { if (k) couper(); inserer(x); });
    };
    let annule = false;
    const til = m.match(/^~([\w-]*)(?=\/|:|$)/);
    let i = 0;
    const tilde = (nom: string) => (nom ? this.comptes.get(nom)?.home : this.s.env.HOME);
    if (til && !assign) { const h = tilde(til[1]); if (h !== undefined) { ajouter(h, true); i = til[0].length; } }
    for (; i < m.length; i++) {
      const c = m[i];
      if (q === "'") { if (c === "'") q = ''; else ajouter(c, true); continue; }
      if (c === '\\') {
        const s = m[++i] ?? '';
        if (s === '\n') continue;
        if (q === '"' && !'$`"\\'.includes(s)) ajouter('\\' + s, true); else ajouter(s, true);
        continue;
      }
      if (c === '"') { q = q ? '' : '"'; ouvert = true; continue; }
      if (c === "'" && !q) { q = "'"; ouvert = true; continue; }
      if (c === '`') { const f = m.indexOf('`', i + 1); if (f < 0) { ajouter(c, true); continue; } inserer(this.capture(m.slice(i + 1, f).replace(/\\([`$\\])/g, '$1'))); i = f; continue; }
      if (c === '$') {
        const r = m.slice(i + 1);
        let x: RegExpMatchArray | null;
        if (r[0] === "'" && !q) { const f = r.slice(1).search(/(?<!\\)'/); ajouter(echap(r.slice(1, f + 1)), true); ouvert = true; i += f + 2; continue; }
        if (r.startsWith('((')) { const f = fermant(r, 0, '(', ')'); if (f > 0 && r[f - 1] === ')') { inserer(String(this.calculer(r.slice(2, f - 1)))); i += f + 1; continue; } }
        if (r[0] === '(') { const f = fermant(r, 0, '(', ')'); if (f < 0) throw new Erreur('fin de fichier inattendue : « ) » manquante'); inserer(this.capture(r.slice(1, f))); i += f + 1; continue; }
        if (r[0] === '{') { const f = fermant(r, 0, '{', '}'); if (f < 0) throw new Erreur('fin de fichier inattendue : « } » manquante'); insererParam(this.parametre(r.slice(1, f))); i += f + 1; continue; }
        if ((x = r.match(/^([A-Za-z_]\w*|[?$#@*\d])/))) { insererParam(x[1] === '@' || x[1] === '*' ? { v: '', l: [...this.s.args], at: x[1] === '@' } : { v: this.variable(x[1]) }); i += x[0].length; continue; }
      }
      if (c === '~' && m[i - 1] === ':' && !q && decouperMots === false) { const h = m.slice(i).match(/^~([\w-]*)/)!; const d = tilde(h[1]); if (d !== undefined) { ajouter(d, true); i += h[0].length - 1; continue; } }
      ajouter(c, q !== '');
    }
    if (!dernier().length && (champs.length > 1 ? !ouvert : !ouvert || annule)) champs.pop();
    return champs;
  }
  private motifMot(m: string, regex = false): string {
    return this.champs(m, false).map((f) => f.map((x) => (x.q && (regex ? /[.*+?^${}()|[\]\\]/ : /[*?[\]\\!^-]/).test(x.c) ? '\\' + x.c : x.c)).join('')).join('');
  }
  /** Accolades, développements, jokers, retrait des quotes. */
  private developper(brut: string, mots = true): string[] {
    if (!mots) return [this.champs(brut, false).map((f) => f.map((x) => x.c).join('')).join(' ')];
    return this.accolades(brut).flatMap((m) => this.champs(m, true).flatMap((f) => {
      const txt = f.map((x) => x.c).join('');
      if (!f.some((x) => !x.q && '*?['.includes(x.c))) return [txt];
      const r = this.joker(f.map((x) => (x.q && /[*?[\]\\!^-]/.test(x.c) ? '\\' + x.c : x.c)).join(''));
      return r.length ? r : [txt];
    }));
  }
  private motif(p: string, chemin = true): RegExp {
    let r = '';
    const tout = chemin ? '[^/]' : '[^]';
    for (let i = 0; i < p.length; i++) {
      const c = p[i];
      if (c === '\\') r += ech(p[++i] ?? '');
      else if (c === '*') r += tout + '*';
      else if (c === '?') r += tout;
      else if (c === '[') {
        let f = i + 1; if (p[f] === '!' || p[f] === '^') f++; if (p[f] === ']') f++;
        while (f < p.length && p[f] !== ']') f += p[f] === '\\' ? 2 : p.startsWith('[:', f) ? Math.max(2, p.indexOf(':]', f) + 2 - f) : 1;
        if (f >= p.length) { r += '\\['; continue; }
        r += '[' + classes(p.slice(i + 1, f).replace(/^[!^]/, '^').replace(/\\(.)/g, (_, x) => (']^\\-'.includes(x) ? '\\' + x : x))) + ']'; i = f;
      } else r += ech(c);
    }
    try { return new RegExp('^' + r + '$', 'su'); } catch { return /^$(?!)/; }
  }
  private joker(p: string): string[] {
    const abs = p.startsWith('/');
    const parts = p.split('/').filter(Boolean);
    let bases = [abs ? '/' : ''];
    parts.forEach((part, k) => {
      const suite: string[] = [];
      for (const b of bases) {
        const colle = (n: string) => (b === '' ? n : b.endsWith('/') ? b + n : b + '/' + n);
        if (!/(^|[^\\])[*?[]/.test(part)) {
          const n = colle(part.replace(/\\(.)/g, '$1'));
          if (this.voir(n, false).n || part === '..' || part === '.') suite.push(n);
          continue;
        }
        const d = this.voir(b || '.');
        if (!d.n || d.n.t !== 'd' || !this.peut(d.n, 4)) continue;
        const re = this.motif(part);
        for (const n of [...d.n.e.keys()].sort(motsLs.compare)) {
          if (n.startsWith('.') && !part.startsWith('.')) continue;
          if (re.test(n) && (k === parts.length - 1 || this.voir(colle(n)).n?.t === 'd')) suite.push(colle(n));
        }
      }
      bases = suite;
    });
    return p.endsWith('/') ? bases.filter((b) => this.voir(b).n?.t === 'd').map((b) => b + '/') : bases;
  }

  // --- Commandes ----------------------------------------------------------------
  private localiser(nom: string): string | null {
    for (const d of (this.variable('PATH')).split(':')) { const v = this.voir((d || '.') + '/' + nom); if (v.n && v.n.t === 'f' && this.peut(v.n, 1)) return d + '/' + nom; }
    return null;
  }
  private commande(mots: string[], io: Io): number {
    const [nom, ...a] = mots;
    const fn = this.s.fn[nom];
    if (fn) {
      if (this.s.loc.length > 50) throw new Stop();
      const ses = this.s, args = ses.args; ses.args = a; ses.loc.push({});
      try { this.une(fn, io); return this.code; } catch (e) { if (e instanceof Saut && e.type === 'return') return e.n; throw e; } finally {
        ses.args = args;
        for (const [n, o] of Object.entries(ses.loc.pop()!)) { if (o.v === undefined) delete ses.env[n]; else ses.env[n] = o.v; if (o.t) ses.tab[n] = o.t; else delete ses.tab[n]; }
      }
    }
    if (INTERNES.includes(nom)) return this.coder(nom, a, io);
    if (!nom.includes('/')) {
      if (nom === 'clear') { this.effacer = true; return 0; }
      const p = this.localiser(nom);
      if (p) return this.executer(p, nom, a, io);
      io.err.w(`${this.pre}: ${nom} : commande introuvable\n`);
      return 127;
    }
    return this.executer(nom, nom.split('/').pop()!, a, io);
  }
  private executer(chemin: string, nom: string, a: string[], io: Io): number {
    const v = this.voir(chemin);
    if (!v.n) { io.err.w(`${this.pre}: ${chemin}: ${v.err}\n`); return v.err === REFUS ? 126 : 127; }
    if (v.n.t === 'd') { io.err.w(`${this.pre}: ${chemin}: est un dossier\n`); return 126; }
    if (!this.peut(v.n, 1)) { io.err.w(`${this.pre}: ${chemin}: ${REFUS}\n`); return 126; }
    if (v.n.c.startsWith('\u007fELF')) return this.coder(nom, a, io);
    const sb = v.n.c.match(/^#!\s*(\S+)/)?.[1];
    if (sb && !/\/(ba|da)?sh$/.test(sb) && !/env$/.test(sb)) { io.err.w(`${this.pre}: ${chemin}: ${sb}: mauvais interpréteur: ${NOFILE}\n`); return 126; }
    return this.script(chemin, v.n, a, io);
  }
  private script(chemin: string, n: Noeud, args: string[], io: Io, trace = false): number {
    if (!this.peut(n, 4)) { io.err.w(`${chemin}: ${chemin}: ${REFUS}\n`); return 126; }
    const niv = this.sessions.length, p = this.s;
    const env = Object.fromEntries(Object.entries(p.env).filter(([k]) => p.exp.includes(k)));
    this.sessions.push({ ...neuve(p.user, p.groupes, p.cwd, p.umask, env), args, script: chemin, trace });
    const ligne = this.ligne;
    try { this.lancer(n.c, io); } catch (e) { if (!(e instanceof Saut)) throw e; this.code = e.type === 'exit' ? e.n : 0; } finally { this.sessions.length = niv; this.ligne = ligne; }
    return this.code;
  }
  private coder(nom: string, a: string[], io: Io): number {
    const f = (this as any)['c_' + ({ '.': 'source', '[': 'crochet', break: 'sortir' }[nom] ?? nom)] as ((a: string[], io: Io) => number | void) | undefined;
    if (!f) { io.err.w(`${nom} : non disponible dans ce simulateur\n`); return 1; }
    if (a.includes('--help') && !INTERNES.includes(nom)) { io.out.w(`Utilisation : ${nom} [OPTION]…\n${MANUEL[nom] ?? ''}\n`); return 0; }
    try { return f.call(this, a, io) || 0; } catch (e) {
      if (!(e instanceof Erreur)) throw e;
      io.err.w(`${INTERNES.includes(nom) ? this.pre + ': ' : ''}${nom}: ${e.message}\n`); return 1;
    }
  }
  /** Une ligne tapée au clavier (affichée à l'écran), ou undefined après Ctrl+D. */
  private touche(secret = false): string | undefined {
    const l = this.clavier.shift();
    if (l === undefined) throw new BesoinClavier(secret);
    if (l === '\x04') return undefined;
    if (!secret) this.ecran(false).w(l + '\n');
    return l;
  }
  private entree(io: Io): string {
    if (io.in === null) { let t = ''; for (let l = this.touche(); l !== undefined; l = this.touche()) t += l + '\n'; return t; }
    const r = io.in.t.slice(io.in.p); io.in.p = io.in.t.length;
    return r;
  }
  /** Lit les fichiers donnés (ou l'entrée standard), en signalant les erreurs. */
  private lire(nom: string, fichiers: string[], io: Io): { nom: string; c: string }[] {
    if (!fichiers.length) return [{ nom: '', c: this.entree(io) }];
    const r: { nom: string; c: string }[] = [];
    for (const f of fichiers) {
      if (f === '-') { r.push({ nom: '-', c: this.entree(io) }); continue; }
      try { r.push({ nom: f, c: this.ouvrirLecture(f) }); } catch (e) { if (!(e instanceof Erreur)) throw e; io.err.w(`${nom}: ${f}: ${e.message}\n`); this.rate = true; }
    }
    return r;
  }
  private rate = false;
  private fin(): number { const r = this.rate ? 1 : 0; this.rate = false; return r; }

  // Programmation
  c_read(a: string[], io: Io) {
    const { o, r } = opts(a, 'pantdu');
    if (o.get('p') && io.in === null) io.err.w(o.get('p')!);
    let l: string | undefined;
    if (io.in === null) l = this.touche(o.has('s'));
    else if (io.in.p < io.in.t.length) { const f = io.in.t.indexOf('\n', io.in.p); l = io.in.t.slice(io.in.p, f < 0 ? undefined : f); io.in.p = f < 0 ? io.in.t.length : f + 1; }
    const ok = l !== undefined;
    l ??= '';
    if (!o.has('r')) l = l.replace(/\\(.)/g, '$1');
    if (o.has('n')) l = l.slice(0, +o.get('n')!);
    const ifs = this.s.env.IFS ?? ' \t\n';
    const blanc = [...ifs].filter((c) => /\s/.test(c)), sep = (c: string) => ifs.includes(c);
    const oter = (s: string) => { let d = 0, f = s.length; while (d < f && blanc.includes(s[d])) d++; while (f > d && blanc.includes(s[f - 1])) f--; return s.slice(d, f); };
    if (o.get('a')) { const t = new Map<string, string>(); oter(l).split(new RegExp('[' + ifs.replace(/[\]\\^-]/g, '\\$&') + ']+')).filter(Boolean).forEach((x, i) => t.set(String(i), x)); this.s.tab[o.get('a')!] = { a: false, m: t }; return ok ? 0 : 1; }
    if (!r.length) { this.s.env.REPLY = l; return ok ? 0 : 1; }
    let reste = oter(l);
    r.forEach((n, i) => {
      if (i === r.length - 1) { this.poser(n, reste); return; }
      let k = 0; while (k < reste.length && !sep(reste[k])) k++;
      this.poser(n, reste.slice(0, k));
      let j = k; while (j < reste.length && blanc.includes(reste[j])) j++;
      if (j < reste.length && sep(reste[j]) && !blanc.includes(reste[j])) j++; while (j < reste.length && blanc.includes(reste[j])) j++;
      reste = reste.slice(j);
    });
    return ok ? 0 : 1;
  }
  c_sortir(a: string[]): number { throw new Saut('break', +(a[0] ?? 1)); }
  c_continue(a: string[]): number { throw new Saut('continue', +(a[0] ?? 1)); }
  c_return(a: string[], io: Io): number {
    if (!this.s.loc.length && !this.s.script && !this.source) { io.err.w(`${this.pre}: return: possible seulement dans une fonction ou un script chargé avec source\n`); return 1; }
    throw new Saut('return', a[0] === undefined ? this.code0 : ((parseInt(a[0], 10) || 0) % 256 + 256) % 256);
  }
  c_shift(a: string[]) { const n = +(a[0] ?? 1); if (n > this.s.args.length) return 1; this.s.args = this.s.args.slice(n); }
  c_eval(a: string[], io: Io) { this.lancer(a.join(' '), io); return this.code; }
  c_let(a: string[]) { let v = 0; for (const x of a) v = this.calculer(x); return v ? 0 : 1; }
  c_declare(a: string[], io: Io) { if (a.includes('-p') || !a.length) this.c_set([], io); }
  c_local() {}
  c_readonly() {}
  c_exit(a: string[], io: Io) {
    const n = a[0] === undefined ? this.code0 : ((parseInt(a[0], 10) || 0) % 256 + 256) % 256;
    if (this.s.script || this.s.sous) throw new Saut('exit', n);
    if (this.sessions.length > 1) { this.sessions.pop(); io.out.w('exit\n'); return n; }
    io.out.w('(tu es déjà dans le premier shell : rien à quitter)\n');
  }
  c_crochet(a: string[]) {
    if (a[a.length - 1] !== ']') throw new Erreur('« ] » manquant');
    return this.c_test(a.slice(0, -1));
  }
  c_test(a: string[]): number {
    let i = 0;
    const ou = (): boolean => { let v = et(); while (a[i] === '-o') { i++; const w = et(); v = v || w; } return v; };
    const et = (): boolean => { let v = non(); while (a[i] === '-a') { i++; const w = non(); v = v && w; } return v; };
    const non = (): boolean => { if (a[i] === '!' && a.length - i > 1) { i++; return !non(); } if (a[i] === '(' && a.length - i > 1) { i++; const v = ou(); i++; return v; } return prim(); };
    const prim = (): boolean => {
      if (i >= a.length) return false;
      if (/^(==?|!=|<|>|-(eq|ne|lt|le|gt|ge|nt|ot))$/.test(a[i + 1] ?? '') && a.length - i > 2) { const [x, o, z] = a.slice(i, i + 3); i += 3; if (/^-(eq|ne|lt|le|gt|ge)$/.test(o)) for (const s of [x, z]) if (!/^\s*-?\d+\s*$/.test(s)) throw new Erreur(`${s} : nombre entier attendu comme expression`); return this.binaire(x, o, z); }
      if (/^-[a-zA-Z]$/.test(a[i]) && i + 1 < a.length) { i += 2; return this.unaire(a[i - 2], a[i - 1]); }
      return a[i++] !== '';
    };
    const r = ou();
    if (i < a.length) throw new Erreur(a.length > 3 ? 'trop d\'arguments' : `${a[i]} : opérateur binaire attendu`);
    return r ? 0 : 1;
  }
  c_bash(a: string[], io: Io) {
    const trace = a[0] === '-x'; if (trace) a = a.slice(1);
    const p = this.s;
    const env = Object.fromEntries(Object.entries(p.env).filter(([k]) => p.exp.includes(k)));
    if (a[0] === '-c') {
      const niv = this.sessions.length;
      this.sessions.push({ ...neuve(p.user, p.groupes, p.cwd, p.umask, env), args: a.slice(3), script: a[2] ?? 'bash', trace });
      try { this.lancer(a[1] ?? '', io); } catch (e) { if (!(e instanceof Saut)) throw e; this.code = e.n; } finally { this.sessions.length = niv; }
      return this.code;
    }
    if (!a[0]) {
      if (io.in) { this.lancer(this.entree(io), io); return this.code; }
      this.sessions.push({ ...neuve(p.user, p.groupes, p.cwd, p.umask, env), inter: true }); return 0;
    }
    const v = this.voir(a[0]);
    if (!v.n) { io.err.w(`bash: ${a[0]}: ${v.err}\n`); return 127; }
    if (v.n.t === 'd') { io.err.w(`bash: ${a[0]}: est un dossier\n`); return 126; }
    return this.script(a[0], v.n, a.slice(1), io, trace);
  }
  c_source(a: string[], io: Io) {
    if (!a[0]) { io.err.w(`${this.pre}: source: nom de fichier nécessaire en argument\n`); return 2; }
    let p = a[0];
    if (!p.includes('/')) for (const d of this.variable('PATH').split(':')) { const v = this.voir(d + '/' + p); if (v.n?.t === 'f' && this.peut(v.n, 4)) { p = d + '/' + p; break; } }
    let c: string; try { c = this.ouvrirLecture(p); } catch (e) { if (!(e instanceof Erreur)) throw e; io.err.w(`${this.pre}: ${a[0]}: ${e.message}\n`); return 1; }
    const args = this.s.args; if (a.length > 1) this.s.args = a.slice(1);
    this.source++;
    try { this.lancer(c, io); } catch (e) { if (!(e instanceof Saut) || e.type !== 'return') throw e; this.code = e.n; } finally { this.source--; this.s.args = args; }
    return this.code;
  }

  // Navigation et affichage
  c_pwd(_: string[], io: Io) { io.out.w(this.s.cwd + '\n'); }
  c_cd(a: string[], io: Io) {
    const cible = a[0] === '-' ? this.s.env.OLDPWD ?? this.s.cwd : a[0] ?? this.s.env.HOME;
    if (a.length > 1) { io.err.w(`${this.pre}: cd: trop d'arguments\n`); return 1; }
    const v = this.voir(cible);
    const err = !v.n ? v.err : v.n.t !== 'd' ? "N'est pas un dossier" : !this.peut(v.n, 1) ? REFUS : '';
    if (err) { io.err.w(`${this.pre}: cd: ${cible}: ${err}\n`); return 1; }
    this.s.env.OLDPWD = this.s.cwd; this.s.cwd = this.absolu(cible); this.s.env.PWD = this.s.cwd;
    if (a[0] === '-') io.out.w(this.s.cwd + '\n');
  }
  c_echo(a: string[], io: Io) {
    let n = false, e = false;
    while (a.length && /^-[neE]+$/.test(a[0])) { n ||= a[0].includes('n'); e ||= a[0].includes('e'); a = a.slice(1); }
    let t = a.join(' ');
    if (e) t = echap(t);
    io.out.w(t + (n ? '' : '\n'));
  }
  c_printf(a: string[], io: Io) {
    const [f = '', ...r] = a; let reste = [...r];
    do { io.out.w(echap(f).replace(/%(-?\d*)([sdi%])/g, (_, l, c) => { if (c === '%') return '%'; const v = reste.shift() ?? (c === 's' ? '' : '0'); return l.startsWith('-') ? v.padEnd(+l.slice(1)) : v.padStart(+l || 0); })); } while (reste.length && /%[^%]/.test(f));
  }
  private ligneL(n: Noeud, nom: string, w: number[], h: boolean, tty: boolean) {
    const t = this.taille(n);
    const d = new Date(n.d);
    const date = `${String(d.getDate()).padStart(2)} ${MOIS[d.getMonth()].padEnd(5)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const taille = n.t === 'c' || n.t === 'b' ? numeros(nom) : h ? humain(t) : String(t);
    return `${mode(n)} ${String(liens(n)).padStart(w[0])} ${n.u.padEnd(w[1])} ${n.g.padEnd(w[2])} ${taille.padStart(w[3])} ${date} ${quote(nom, tty)}${n.t === 'l' ? ' -> ' + n.c : ''}`;
  }
  private taille(n: Noeud) { return n.t === 'd' ? 4096 : n.t === 'c' || n.t === 'b' ? 0 : octets(n.c); }
  c_ls(a: string[], io: Io) {
    const { o, r } = opts(a);
    const tout = o.has('a'), presque = o.has('A'), long = o.has('l') || o.has('n'), parLigne = o.has('1') || !io.out.tty;
    const tty = Boolean(io.out.tty);
    let rate = 0;
    const trier = (l: [string, Noeud][]) => {
      l.sort((x, y) => (o.has('S') ? this.taille(y[1]) - this.taille(x[1]) : o.has('t') ? y[1].d - x[1].d : 0) || motsLs.compare(x[0], y[0]));
      if (o.has('r')) l.reverse();
      return l;
    };
    const afficher = (l: [string, Noeud][], total: boolean) => {
      if (long) {
        if (total) io.out.w('total ' + (o.has('h') ? humain(l.reduce((s, [, n]) => s + blocs(n, this.taille(n)) * 1024, 0)) : l.reduce((s, [, n]) => s + blocs(n, this.taille(n)), 0)) + '\n');
        const w = [0, 0, 0, 0];
        for (const [nom, n] of l) { const t = n.t === 'c' || n.t === 'b' ? numeros(nom) : o.has('h') ? humain(this.taille(n)) : String(this.taille(n)); [String(liens(n)), n.u, n.g, t].forEach((x, i) => (w[i] = Math.max(w[i], x.length))); }
        for (const [nom, n] of l) io.out.w((o.has('i') ? inode(n) + ' ' : '') + this.ligneL(n, nom, w, o.has('h'), tty) + '\n');
      } else if (l.length) {
        const noms = l.map(([nom, n]) => (o.has('i') ? inode(n) + ' ' : '') + quote(nom, tty) + (!o.has('F') ? '' : n.t === 'd' ? '/' : n.t === 'l' ? '@' : n.t === 'f' && n.m & 0o111 ? '*' : ''));
        io.out.w(noms.join(parLigne ? '\n' : '  ') + '\n');
      }
    };
    const fichiers: [string, Noeud][] = [], dossiers: string[] = [];
    for (const p of r.length ? r : ['.']) {
      const v = this.voir(p, !(long || o.has('d')));
      if (!v.n) { io.err.w(`ls: impossible d'accéder à '${p}': ${v.err}\n`); rate = 2; continue; }
      if (v.n.t === 'd' && !o.has('d')) dossiers.push(p); else fichiers.push([p, v.n]);
    }
    if (fichiers.length) afficher(trier(fichiers), false);
    let premier = !fichiers.length;
    const titre = r.length > 1 || o.has('R');
    const montrer = (p: string) => {
      const v = this.voir(p), n = v.n!;
      if (titre) io.out.w((premier ? '' : '\n') + quote(p, tty) + ':\n');
      premier = false;
      if (!this.peut(n, 4)) { io.err.w(`ls: impossible d'ouvrir le répertoire '${p}': ${REFUS}\n`); rate = 2; return; }
      let l: [string, Noeud][] = trier([...n.e].filter(([k]) => tout || presque || !k.startsWith('.')));
      if (tout) l = [['.', n], ['..', this.voir(this.absolu(p) + '/..').n ?? n], ...l];
      if (!this.peut(n, 1) && (long || tout)) {
        for (const [k] of l) if (k !== '.' && k !== '..') io.err.w(`ls: impossible d'accéder à '${p === '.' ? k : p.replace(/\/$/, '') + '/' + k}': ${REFUS}\n`);
        rate = 2;
        if (long) { io.out.w('total 0\n'); for (const [k, x] of l) io.out.w(`${x.t === 'd' ? 'd' : '-'}????????? ? ? ? ?            ? ${k}\n`); return; }
      }
      afficher(l, true);
      if (o.has('R')) for (const [k, x] of l) if (x.t === 'd' && k !== '.' && k !== '..') montrer((p === '/' ? '' : p.replace(/\/$/, '')) + '/' + k);
    };
    for (const p of dossiers) montrer(p);
    return rate;
  }
  c_cat(a: string[], io: Io) {
    const { o, r } = opts(a); let i = 0;
    for (const x of r.length ? r : ['-']) for (const f of this.lire('cat', [x], io)) {
      if (!o.has('n') && !o.has('b')) { io.out.w(f.c); continue; }
      io.out.w(lignes(f.c).map((l) => (o.has('b') && !l ? '' : String(++i).padStart(6) + '\t') + l + '\n').join(''));
    }
    return this.fin();
  }
  c_less(a: string[], io: Io) { return this.c_cat(a.filter((x) => !x.startsWith('-')), io); }
  c_more(a: string[], io: Io) { return this.c_less(a, io); }
  c_nano(_: string[], io: Io) { io.err.w('nano ne marche pas dans ce simulateur : utilise echo "texte" > fichier\n'); return 1; }
  c_clear() { this.effacer = true; }

  // Fichiers
  c_touch(a: string[], io: Io) {
    for (const p of opts(a).r) try {
      const v = this.parentOk(p);
      if (v.n) { if (v.n.u !== this.s.user && !this.peut(v.n, 2)) throw new Erreur(REFUS); v.n.d = Date.now(); continue; }
      if (!this.peut(v.parent, 3)) throw new Erreur(REFUS);
      v.parent.e.set(v.nom, this.nouveau(v.parent, 'f', 0o666 & ~this.s.umask));
    } catch (e) { if (!(e instanceof Erreur)) throw e; io.err.w(`touch: impossible de faire un touch '${p}': ${e.message}\n`); this.rate = true; }
    return this.fin();
  }
  c_mkdir(a: string[], io: Io) {
    const { o, r } = opts(a, 'm');
    if (!r.length) { io.err.w('mkdir: opérande manquant\n'); return 1; }
    for (const p of r) try {
      const faire = (q: string, dernier: boolean) => {
        const v = this.parentOk(q.replace(/\/+$/, ''));
        if (v.n) { if (!o.has('p') || v.n.t !== 'd') throw new Erreur('Le fichier existe'); return; }
        if (!this.peut(v.parent, 3)) throw new Erreur(REFUS);
        const n = this.nouveau(v.parent, 'd', 0o777 & ~this.s.umask);
        const m = o.get('m');
        if (m && dernier) n.m = (n.m & 0o2000) | this.calculMode(m, { ...n, m: 0o777 });
        v.parent.e.set(v.nom, n);
        if (o.has('v')) io.out.w(`mkdir: création du répertoire '${q}'\n`);
      };
      if (o.has('p')) { const parts = p.split('/'); let c = ''; parts.forEach((x, i) => { c += (i ? '/' : '') + x; if (x && x !== '.' && x !== '..') faire(c, i === parts.length - 1); }); } else faire(p, true);
    } catch (e) { if (!(e instanceof Erreur)) throw e; io.err.w(`mkdir: impossible de créer le répertoire « ${p} »: ${e.message}\n`); this.rate = true; }
    return this.fin();
  }
  c_rmdir(a: string[], io: Io) {
    const { o, r } = opts(a);
    if (!r.length) { io.err.w('rmdir: opérande manquant\n'); return 1; }
    for (const p of r) {
      // -p : supprime ensuite les parents du chemin, du plus profond au moins profond
      const chemins = [p];
      if (o.has('p')) for (let q = p.replace(/\/+$/, ''); q.includes('/') && (q = q.slice(0, q.lastIndexOf('/')).replace(/\/+$/, '')) && !/(^|\/)\.\.?$/.test(q);) chemins.push(q);
      for (const q of chemins) try {
        if (o.has('v')) io.out.w(`rmdir: suppression du répertoire, '${q}'\n`);
        const v = this.voir(q);
        if (!v.n) throw new Erreur(v.err!);
        if (v.n.t !== 'd') throw new Erreur("N'est pas un dossier");
        if (v.n.e.size) throw new Erreur("Le dossier n'est pas vide");
        const x = this.supprimable(v.parent, v.n); if (x) throw new Erreur(x);
        v.parent.e.delete(v.nom);
      } catch (e) { if (!(e instanceof Erreur)) throw e; io.err.w(`rmdir: échec de suppression de '${q}': ${e.message}\n`); this.rate = true; break; }
    }
    return this.fin();
  }
  c_rm(a: string[], io: Io) {
    const { o, r } = opts(a);
    const rec = o.has('r') || o.has('R'), force = o.has('f');
    if (!r.length && !force) { io.err.w('rm: opérande manquant\n'); return 1; }
    const oter = (parent: Noeud, nom: string, n: Noeud, p: string): void => {
      if (n.t === 'd') {
        if (n.e.size && (!this.peut(n, 4) || !this.peut(n, 3))) { io.err.w(`rm: impossible de supprimer '${p}': ${REFUS}\n`); this.rate = true; return; }
        for (const [k, x] of [...n.e]) oter(n, k, x, p.replace(/\/$/, '') + '/' + k);
        if (n.e.size) return;
      }
      const x = this.supprimable(parent, n);
      if (x) { io.err.w(`rm: impossible de supprimer '${p}': ${x}\n`); this.rate = true; return; }
      const type = n.t === 'd' ? 'répertoire' : n.c ? 'fichier' : 'fichier vide';
      if (o.has('i')) io.out.w(`rm : supprimer ${type} '${p}' ? o   (réponse « oui » simulée)\n`);
      else if (!force && !this.peut(n, 2) && n.t === 'f') io.out.w(`rm : supprimer ${type} '${p}' qui est protégé en écriture ? o   (réponse « oui » simulée)\n`);
      parent.e.delete(nom);
      if (o.has('v')) io.out.w(`${n.t === 'd' ? 'répertoire ' : ''}'${p}' supprimé\n`);
    };
    for (const p of r) {
      const v = this.voir(p, false);
      if (!v.n) { if (!force || v.err !== NOFILE) { io.err.w(`rm: impossible de supprimer '${p}': ${v.err}\n`); this.rate = true; } continue; }
      if (v.n === this.racine) { io.err.w("rm: il est dangereux d'opérer récursivement sur '/'\n"); this.rate = true; continue; }
      if (v.n.t === 'd' && !rec) { io.err.w(`rm: impossible de supprimer '${p}': est un dossier\n`); this.rate = true; continue; }
      oter(v.parent, v.nom, v.n, p);
    }
    return this.fin();
  }
  private destination(dest: string, nb: number): Noeud | null {
    const d = this.voir(dest);
    if (d.n?.t === 'd') return d.n;
    if (nb > 1) throw new Erreur(`la cible '${dest}' : ${d.n ? "N'est pas un dossier" : NOFILE}`);
    return null;
  }
  c_cp(a: string[], io: Io) {
    const { o, r } = opts(a);
    const rec = o.has('r') || o.has('R') || o.has('a'), garde = o.has('p') || o.has('a');
    if (r.length < 2) { io.err.w(r.length ? `cp: opérande de fichier cible manquant après '${r[0]}'\n` : 'cp: opérande fichier manquant\n'); return 1; }
    const dest = r.pop()!, dossier = this.destination(dest, r.length);
    const copier = (src: Noeud, ps: string, pd: string) => {
      try {
        if (src.t === 'd') {
          if (!this.peut(src, 5)) { io.err.w(`cp: impossible d'accéder au répertoire '${ps}': ${REFUS}\n`); this.rate = true; return; }
          const v = this.parentOk(pd);
          let n = v.n;
          if (!n) { if (!this.peut(v.parent, 3)) throw new Erreur(REFUS); n = this.nouveau(v.parent, 'd', (src.m & 0o777 & ~this.s.umask) | 0o700); v.parent.e.set(v.nom, n); if (o.has('v')) io.out.w(`'${ps}' -> '${pd}'\n`); }
          for (const [k, x] of [...src.e]) copier(x, ps + '/' + k, pd + '/' + k);
          n.m = garde ? src.m : (n.m & 0o7000) | (src.m & 0o777 & ~this.s.umask);
          return;
        }
        if (src.t === 'f' && !this.peut(src, 4)) { io.err.w(`cp: impossible d'ouvrir '${ps}' en lecture: ${REFUS}\n`); this.rate = true; return; }
        const v = this.parentOk(pd);
        if (v.n) {
          if (v.n === src) { io.err.w(`cp: '${ps}' et '${pd}' identifient le même fichier\n`); this.rate = true; return; }
          if (!this.peut(v.n, 2)) throw new Erreur(REFUS);
          v.n.c = src.c; v.n.d = Date.now();
          if (garde) { v.n.m = src.m; v.n.d = src.d; }
        } else {
          if (!this.peut(v.parent, 3)) throw new Erreur(REFUS);
          const n = this.nouveau(v.parent, 'f', garde ? src.m : src.m & 0o777 & ~this.s.umask, src.t === 'c' || src.t === 'b' ? '' : src.c);
          if (garde) { n.d = src.d; if (this.s.user === 'root') { n.u = src.u; n.g = src.g; } }
          v.parent.e.set(v.nom, n);
        }
        if (o.has('v')) io.out.w(`'${ps}' -> '${pd}'\n`);
      } catch (e) { if (!(e instanceof Erreur)) throw e; io.err.w(`cp: impossible de créer '${pd}': ${e.message}\n`); this.rate = true; }
    };
    for (const p of r) {
      const v = this.voir(p);
      if (!v.n) { io.err.w(`cp: impossible d'évaluer '${p}': ${v.err}\n`); this.rate = true; continue; }
      if (v.n.t === 'd' && !rec) { io.err.w(`cp: -r non spécifié ; omission du répertoire '${p}'\n`); this.rate = true; continue; }
      copier(v.n, p, dossier ? dest.replace(/\/$/, '') + '/' + (v.nom === '/' ? '' : v.nom) : dest);
    }
    return this.fin();
  }
  c_mv(a: string[], io: Io) {
    const { o, r } = opts(a);
    if (r.length < 2) { io.err.w('mv: opérande manquant\n'); return 1; }
    const dest = r.pop()!, dossier = this.destination(dest, r.length);
    for (const p of r) {
      const v = this.voir(p, false);
      if (!v.n) { io.err.w(`mv: impossible d'évaluer '${p}': ${v.err}\n`); this.rate = true; continue; }
      const pd = dossier && dossier !== v.n ? dest.replace(/\/$/, '') + '/' + v.nom : dest;
      try {
        const d = this.parentOk(pd.replace(/\/+$/, ''));
        if (d.n === v.n) { io.err.w(`mv: '${p}' et '${pd}' identifient le même fichier\n`); this.rate = true; continue; }
        if ((this.absolu(pd) + '/').startsWith(this.absolu(p) + '/')) { io.err.w(`mv: impossible de déplacer '${p}' vers un sous-répertoire de lui-même, '${pd}'\n`); this.rate = true; continue; }
        const x = this.supprimable(v.parent, v.n) || (this.peut(d.parent, 3) ? '' : REFUS); if (x) throw new Erreur(x);
        v.parent.e.delete(v.nom); d.parent.e.set(d.nom, v.n);
        if (o.has('v')) io.out.w(`renommé '${p}' -> '${pd}'\n`);
      } catch (e) { if (!(e instanceof Erreur)) throw e; io.err.w(`mv: impossible de déplacer '${p}' vers '${pd}': ${e.message}\n`); this.rate = true; }
    }
    return this.fin();
  }
  c_ln(a: string[], io: Io) {
    const { o, r } = opts(a); let [cible, nom] = r;
    if (!cible) { io.err.w('ln: opérande manquant\n'); return 1; }
    nom ??= cible.split('/').pop()!;
    const dv = this.voir(nom); if (dv.n?.t === 'd') nom = nom.replace(/\/$/, '') + '/' + cible.split('/').pop();
    const v = this.parentOk(nom);
    if (v.n) { io.err.w(`ln: impossible de créer le lien '${nom}': Le fichier existe\n`); return 1; }
    if (!this.peut(v.parent, 3)) { io.err.w(`ln: impossible de créer le lien '${nom}': ${REFUS}\n`); return 1; }
    if (o.has('s')) { const n = this.nouveau(v.parent, 'f', 0o777, cible); n.t = 'l'; v.parent.e.set(v.nom, n); return; }
    const s = this.voir(cible);
    if (!s.n) { io.err.w(`ln: impossible d'accéder à '${cible}': ${s.err}\n`); return 1; }
    if (s.n.t === 'd') { io.err.w(`ln: ${cible}: lien physique non autorisé pour un répertoire\n`); return 1; }
    v.parent.e.set(v.nom, s.n);
  }

  // Droits
  private calculMode(spec: string, n: Noeud): number {
    if (/^[0-7]{1,4}$/.test(spec)) { const v = parseInt(spec, 8); return n.t === 'd' && spec.length < 4 ? (n.m & 0o6000) | v : v; }
    let m = n.m;
    for (const bloc of spec.split(',')) {
      const x = bloc.match(/^([ugoa]*)((?:[+\-=][rwxXstugo]*)+)$/);
      if (!x) throw new Erreur(`mode incorrect : « ${spec} »`);
      const sans = !x[1], qui = sans || x[1].includes('a') ? 'ugo' : x[1];
      for (const op of x[2].match(/[+\-=][rwxXstugo]*/g)!) {
        for (const c of 'ugo') {
          if (!qui.includes(c)) continue;
          const dec = { u: 6, g: 3, o: 0 }[c]!;
          let b = 0, sp = 0;
          for (const l of op.slice(1)) {
            if (l === 'r') b |= 4; else if (l === 'w') b |= 2; else if (l === 'x') b |= 1;
            else if (l === 'X') { if (n.t === 'd' || m & 0o111) b |= 1; }
            else if (l === 's') { if (c === 'u') sp |= 0o4000; if (c === 'g') sp |= 0o2000; }
            else if (l === 't') { if (c === 'o') sp |= 0o1000; }
            else b |= (n.m >> { u: 6, g: 3, o: 0 }[l]!) & 7;
          }
          let v = b << dec;
          if (sans) v &= ~this.s.umask;
          if (op[0] === '+') m |= v | sp;
          else if (op[0] === '-') m &= ~(v | sp);
          else m = (m & ~(7 << dec) & ~(c === 'u' && n.t !== 'd' ? 0o4000 : c === 'g' && n.t !== 'd' ? 0o2000 : 0)) | v | sp;
        }
      }
    }
    return m;
  }
  private parcourir(nom: string, chemins: string[], rec: boolean, io: Io, f: (n: Noeud, p: string) => void) {
    const aller = (n: Noeud, p: string) => {
      f(n, p);
      if (!rec || n.t !== 'd') return;
      if (!this.peut(n, 5)) { io.err.w(`${nom}: impossible de lire le répertoire '${p}': ${REFUS}\n`); this.rate = true; return; }
      for (const [k, x] of [...n.e]) if (x.t !== 'l') aller(x, p.replace(/\/$/, '') + '/' + k);
    };
    for (const p of chemins) {
      const v = this.voir(p);
      if (!v.n) { io.err.w(`${nom}: impossible d'accéder à '${p}': ${v.err}\n`); this.rate = true; } else aller(v.n, p);
    }
  }
  c_chmod(a: string[], io: Io) {
    // « -x » ou « -w » seul est un mode, pas une option
    const rec = a.some((x) => /^-R$|^--recursive$/.test(x)), verb = a.includes('-v');
    const r = a.filter((x) => !['-R', '--recursive', '-v'].includes(x));
    const [spec, ...ch] = r;
    if (!spec || !ch.length) { io.err.w(spec ? `chmod: opérande manquant après '${spec}'\n` : 'chmod: opérande manquant\n'); return 1; }
    if (!/^[0-7]{1,4}$/.test(spec) && !/^([ugoa]*([+\-=][rwxXstugo]*)+)(,[ugoa]*([+\-=][rwxXstugo]*)+)*$/.test(spec)) { io.err.w(`chmod: mode incorrect : « ${spec} »\n`); return 1; }
    this.parcourir('chmod', ch, rec, io, (n, p) => {
      if (this.s.user !== 'root' && n.u !== this.s.user) { io.err.w(`chmod: modification des droits de '${p}': ${INTERDIT}\n`); this.rate = true; return; }
      const av = mode(n); n.m = this.calculMode(spec, n);
      if (verb) io.out.w(`le mode de '${p}' a été modifié de ${av.slice(1)} en ${mode(n).slice(1)}\n`);
    });
    return this.fin();
  }
  c_chown(a: string[], io: Io) {
    const { o, r } = opts(a); const [spec, ...ch] = r;
    if (!spec || !ch.length) { io.err.w('chown: opérande manquant\n'); return 1; }
    let [u, g] = spec.split(':') as [string, string | undefined];
    if (u && !this.comptes.has(u)) { io.err.w(`chown: utilisateur incorrect : « ${spec} »\n`); return 1; }
    if (g && !this.groupes.has(g)) { io.err.w(`chown: groupe incorrect : « ${spec} »\n`); return 1; }
    if (u && g === '') g = this.nomGroupe(this.comptes.get(u)!.gid);
    this.parcourir('chown', ch, o.has('R'), io, (n, p) => {
      const root = this.s.user === 'root';
      if (!root && u && u !== n.u) { io.err.w(`chown: modification du propriétaire de '${p}': ${INTERDIT}\n`); this.rate = true; return; }
      if (!root && g && (n.u !== this.s.user || !this.s.groupes.includes(g))) { io.err.w(`chown: modification du groupe de '${p}': ${INTERDIT}\n`); this.rate = true; return; }
      if (u) n.u = u; if (g) n.g = g;
    });
    return this.fin();
  }
  c_chgrp(a: string[], io: Io) {
    const { o, r } = opts(a); const [g, ...ch] = r;
    if (!g || !ch.length) { io.err.w('chgrp: opérande manquant\n'); return 1; }
    if (!this.groupes.has(g)) { io.err.w(`chgrp: groupe incorrect : « ${g} »\n`); return 1; }
    this.parcourir('chgrp', ch, o.has('R'), io, (n, p) => {
      if (this.s.user !== 'root' && (n.u !== this.s.user || !this.s.groupes.includes(g))) { io.err.w(`chgrp: modification du groupe de '${p}': ${INTERDIT}\n`); this.rate = true; return; }
      n.g = g;
    });
    return this.fin();
  }
  c_umask(a: string[], io: Io) {
    if (!a.length) { io.out.w(this.s.umask.toString(8).padStart(4, '0') + '\n'); return; }
    if (a[0] === '-S') { const m = 0o777 & ~this.s.umask; io.out.w(['u', 'g', 'o'].map((c, i) => `${c}=${rwx(m >> (6 - 3 * i)).replace(/-/g, '')}`).join(',') + '\n'); return; }
    if (!/^[0-7]{1,4}$/.test(a[0])) {
      try { this.s.umask = 0o777 & ~this.calculMode(a[0], { ...this.noeud('f', 0o777 & ~this.s.umask, '', '') }); } catch { io.err.w(`${this.pre}: umask: ${a[0]}: nombre octal hors plage\n`); return 1; }
      return;
    }
    this.s.umask = parseInt(a[0], 8) & 0o777;
  }
  c_stat(a: string[], io: Io) {
    const { o, r } = opts(a, 'c');
    for (const p of r) {
      const v = this.voir(p, false);
      if (!v.n) { io.err.w(`stat: impossible d'exécuter statx sur '${p}': ${v.err}\n`); this.rate = true; continue; }
      const n = v.n, oct = n.m.toString(8);
      const f = o.get('c');
      const type = { d: 'répertoire', f: n.c ? 'fichier' : 'fichier vide', c: 'fichier spécial de caractères', b: 'fichier spécial de blocs', l: 'lien symbolique' }[n.t];
      const uid = this.comptes.get(n.u)?.uid ?? 0, gid = this.groupes.get(n.g)?.gid ?? 0;
      if (f) io.out.w(f.replace(/%([AaUGnsFugh])/g, (_, k) => ({ A: mode(n), a: oct, U: n.u, G: n.g, n: p, s: String(this.taille(n)), F: type, u: String(uid), g: String(gid), h: String(liens(n)) } as any)[k]) + '\n');
      else io.out.w(`  Fichier : ${p}\n   Taille : ${this.taille(n)}\t${type}\n   Accès : (${oct.padStart(4, '0')}/${mode(n)})  UID : (${String(uid).padStart(5)}/${n.u.padStart(8)})   GID : (${String(gid).padStart(5)}/${n.g.padStart(8)})\n`);
    }
    return this.fin();
  }
  c_file(a: string[], io: Io) {
    for (const p of a) {
      const v = this.voir(p, false), n = v.n;
      io.out.w(`${p}: ${!n ? `cannot open (${v.err})` : n.t === 'd' ? 'directory' : n.t === 'l' ? 'symbolic link to ' + n.c : n.t === 'c' ? `character special (${numeros(p).replace(', ', '/')})` : n.t === 'b' ? `block special (${numeros(p).replace(', ', '/')})` : n.c.startsWith('\u007fELF') ? 'ELF 64-bit LSB pie executable, x86-64' : !n.c ? 'empty' : n.c.startsWith('#!/bin/bash') ? 'Bourne-Again shell script, Unicode text, UTF-8 text executable' : /[^\x00-\x7f]/.test(n.c) ? 'Unicode text, UTF-8 text' : 'ASCII text'}\n`);
    }
  }

  // Comptes
  private idTexte(login: string, gs: string[]) {
    const c = this.comptes.get(login)!, g = this.nomGroupe(c.gid);
    const f = (x: string) => `${this.groupes.get(x)?.gid ?? '?'}(${x})`;
    return `uid=${c.uid}(${login}) gid=${c.gid}(${g}) groupes=${gs.map(f).join(',')}`;
  }
  c_id(a: string[], io: Io) {
    const { o, r } = opts(a), l = r[0] ?? this.s.user;
    if (!this.comptes.has(l)) { io.err.w(`id: « ${l} » : utilisateur inexistant\n`); return 1; }
    const gs = r[0] ? this.groupesDe(l) : this.s.groupes, c = this.comptes.get(l)!;
    if (o.has('u')) io.out.w((o.has('n') ? l : c.uid) + '\n');
    else if (o.has('g')) io.out.w((o.has('n') ? this.nomGroupe(c.gid) : c.gid) + '\n');
    else if (o.has('G')) io.out.w(gs.map((x) => (o.has('n') ? x : this.groupes.get(x)!.gid)).join(' ') + '\n');
    else io.out.w(this.idTexte(l, gs) + '\n');
  }
  c_whoami(_: string[], io: Io) { io.out.w(this.s.user + '\n'); }
  c_groups(a: string[], io: Io) {
    if (!a[0]) { io.out.w(this.s.groupes.join(' ') + '\n'); return; }
    for (const l of a) { if (!this.comptes.has(l)) { io.err.w(`groups: « ${l} » : utilisateur inexistant\n`); this.rate = true; } else io.out.w(`${l} : ${this.groupesDe(l).join(' ')}\n`); }
    return this.fin();
  }
  c_su(a: string[], io: Io) {
    const login = a.some((x) => x === '-' || x === '-l' || x === '--login');
    const ic = a.indexOf('-c'), cmd = ic >= 0 ? a[ic + 1] : undefined;
    const l = a.filter((x, i) => !x.startsWith('-') && !(ic >= 0 && i === ic + 1))[0] ?? 'root';
    const c = this.comptes.get(l);
    if (!c) { io.err.w(`su : l'utilisateur ${l} n'existe pas ou l'entrée utilisateur ne contient pas tous les champs requis\n`); return 1; }
    if (this.s.user !== 'root') {
      io.out.w('Mot de passe : (accepté dans le simulateur)\n');
      if (/^[!*]/.test(c.mdp)) { io.err.w("su : Échec d'authentification\n"); return 1; }
    }
    if (c.shell.endsWith('nologin')) { io.err.w('This account is currently not available.\n'); return 1; }
    const env = login ? undefined : { ...this.s.env, HOME: c.home, SHELL: c.shell, ...(l === 'root' ? {} : { USER: l, LOGNAME: l }), ...(this.s.user === 'root' && l !== 'root' ? { PATH: PATH_USER } : {}) };
    this.ouvrir(l, login ? c.home : this.s.cwd, env);
    if (cmd) { this.lancer(cmd, io); this.sessions.pop(); return this.code; }
  }
  c_sudo(a: string[], io: Io) {
    let l = 'root';
    if (a[0] === '-u') { l = a[1]; a = a.slice(2); }
    if (this.s.user !== 'root' && !this.s.groupes.includes('sudo')) { io.err.w(`${this.s.user} n'est pas dans le fichier sudoers.\n`); return 1; }
    if (!this.comptes.has(l)) { io.err.w(`sudo: utilisateur ${l} inconnu\n`); return 1; }
    const interactif = ['-i', '-s'].includes(a[0]);
    if (a[0] === '-l') { io.out.w(`L'utilisateur ${this.s.user} peut utiliser les commandes suivantes sur ${this.host} :\n    (ALL : ALL) ALL\n`); return; }
    if (!a.length) { io.err.w('usage: sudo commande\n'); return 1; }
    const um = this.s.umask;
    this.ouvrir(l, interactif && a[0] === '-i' ? this.comptes.get(l)!.home : this.s.cwd);
    if (interactif) return;
    this.s.env.PATH = PATH_ROOT; this.s.umask = um;
    const n = this.sessions.length;
    let code = 0;
    // Les commandes internes (cd, umask…) n'existent pas pour sudo
    if (a[0] === 'su') { const av = this.sessions.pop()!; this.sessions.push(av); code = this.c_su(a.slice(1), io) || 0; this.sessions.splice(n - 1, 1); return code; }
    if (!a[0].includes('/') && !this.localiser(a[0])) { io.err.w(`sudo: ${a[0]} : commande introuvable\n`); code = 1; }
    else code = this.commande(a, io);
    this.sessions.length = n - 1;
    return code;
  }
  private admin(io: Io, nom: string, msg = 'seul root peut faire cela') {
    if (this.s.user === 'root') return true;
    io.err.w(`${nom} : ${msg}.\n`); return false;
  }
  private valide(io: Io, nom: string, l: string) {
    if (/^[a-z_][a-z0-9_-]*$/.test(l)) return true;
    io.err.w(`${nom}: nom d'utilisateur ou de groupe « ${l} » incorrect\n`); return false;
  }
  c_adduser(a: string[], io: Io) {
    if (!this.admin(io, 'adduser', "Seul le superutilisateur est autorisé à ajouter un utilisateur ou un groupe au système")) return 1;
    const { o, r } = opts(a, '', ['home', 'shell', 'ingroup', 'uid', 'gecos', 'comment']);
    if (o.has('group')) return this.c_addgroup(a.filter((x) => x !== '--group'), io);
    const [l, g] = r;
    if (!l) { io.err.w('adduser: un seul ou deux noms sont autorisés.\n'); return 1; }
    if (g) {
      if (!this.comptes.has(l)) { io.err.w(`adduser: L'utilisateur « ${l} » n'existe pas.\n`); return 1; }
      if (!this.groupes.has(g)) { io.err.w(`adduser: Le groupe « ${g} » n'existe pas.\n`); return 1; }
      if (this.groupesDe(l).includes(g)) { io.out.w(`info: L'utilisateur « ${l} » appartient déjà au groupe « ${g} ».\n`); return; }
      this.membre(l, g); this.majFichiers(); io.out.w(`info: Ajout de l'utilisateur « ${l} » au groupe « ${g} » ...\n`); return;
    }
    if (!this.valide(io, 'adduser', l)) return 1;
    if (this.comptes.has(l)) { io.err.w(`fatal: L'utilisateur « ${l} » existe déjà.\n`); return 1; }
    const prim = o.get('ingroup');
    if (prim && !this.groupes.has(prim)) { io.err.w(`fatal: Le groupe « ${prim} » n'existe pas.\n`); return 1; }
    this.creerCompte(l, prim, { home: o.get('home'), shell: o.get('shell'), mode: 0o700, mdp: o.has('disabled-password') ? '!' : undefined });
    const c = this.comptes.get(l)!;
    if (o.get('gecos') || o.get('comment')) c.gecos = (o.get('gecos') || o.get('comment'))!;
    this.majFichiers();
    io.out.w(`info: Ajout de l'utilisateur « ${l} » ...\n` + (prim ? '' : `info: Ajout du nouveau groupe « ${l} » (${c.gid}) ...\n`) +
      `info: Ajout du nouvel utilisateur « ${l} » (${c.uid}) avec le groupe « ${this.nomGroupe(c.gid)} (${c.gid}) » ...\ninfo: Création du répertoire personnel « ${c.home} » ...\ninfo: Copie des fichiers depuis « /etc/skel » ...\n(mot de passe et informations : demandés ici dans la réalité)\n`);
  }
  c_useradd(a: string[], io: Io) {
    if (a[0] === '-D') { io.out.w('GROUP=100\nHOME=/home\nINACTIVE=-1\nEXPIRE=\nSHELL=/bin/sh\nSKEL=/etc/skel\nCREATE_MAIL_SPOOL=no\n'); return; }
    if (!this.admin(io, 'useradd', REFUS)) return 1;
    const { o, r } = opts(a, 'sgGdbcuk'), l = r[0];
    if (!l || !this.valide(io, 'useradd', l)) return 1;
    if (this.comptes.has(l)) { io.err.w(`useradd : l'utilisateur « ${l} » existe déjà\n`); return 9; }
    const g = o.get('g'), sec = (o.get('G') ?? '').split(',').filter(Boolean);
    for (const x of [g, ...sec]) if (x && !this.groupes.has(x)) { io.err.w(`useradd : le groupe « ${x} » n'existe pas\n`); return 6; }
    this.creerCompte(l, g, { home: o.get('d') ?? (o.get('b') ? o.get('b') + '/' + l : undefined), shell: o.get('s') ?? '/bin/sh', sansHome: !o.has('m'), mdp: '!', mode: 0o700 });
    if (o.get('c')) this.comptes.get(l)!.gecos = o.get('c')!;
    if (o.get('u')) this.comptes.get(l)!.uid = +o.get('u')!;
    for (const x of sec) this.membre(l, x);
    this.majFichiers();
  }
  private oterCompte(l: string, home: boolean) {
    const c = this.comptes.get(l)!, prim = this.nomGroupe(c.gid);
    this.comptes.delete(l);
    for (const g of this.groupes.values()) g.membres = g.membres.filter((x) => x !== l);
    if (prim === l) this.groupes.delete(l);
    if (home) { const i = c.home.lastIndexOf('/'); this.brut(c.home.slice(0, i) || '/')?.e.delete(c.home.slice(i + 1)); }
    this.majFichiers();
  }
  c_deluser(a: string[], io: Io) {
    if (!this.admin(io, 'deluser', "Seul le superutilisateur est autorisé à supprimer un utilisateur ou un groupe du système")) return 1;
    const { o, r } = opts(a), [l, g] = r;
    if (o.has('group')) return this.c_delgroup(r, io);
    if (!this.comptes.has(l)) { io.err.w(`fatal: L'utilisateur « ${l} » n'existe pas.\n`); return 2; }
    if (g) {
      const gr = this.groupes.get(g);
      if (!gr?.membres.includes(l)) { io.err.w(`fatal: L'utilisateur « ${l} » n'est pas membre du groupe « ${g} ».\n`); return 6; }
      gr.membres = gr.membres.filter((x) => x !== l); this.majFichiers(); io.out.w(`info: Suppression de l'utilisateur « ${l} » du groupe « ${g} » ...\n`); return;
    }
    this.oterCompte(l, o.has('remove-home') || o.has('remove-all-files'));
    io.out.w(`info: Suppression de l'utilisateur « ${l} » ...\n`);
  }
  c_userdel(a: string[], io: Io) {
    if (!this.admin(io, 'userdel', REFUS)) return 1;
    const { o, r } = opts(a);
    if (!this.comptes.has(r[0])) { io.err.w(`userdel : l'utilisateur « ${r[0]} » n'existe pas\n`); return 6; }
    this.oterCompte(r[0], o.has('r'));
  }
  c_addgroup(a: string[], io: Io) {
    if (!this.admin(io, 'addgroup', "Seul le superutilisateur est autorisé à ajouter un utilisateur ou un groupe au système")) return 1;
    const { o, r } = opts(a), g = r[0];
    if (r.length > 1) return this.c_adduser(r, io);
    if (!g || !this.valide(io, 'addgroup', g)) return 1;
    if (this.groupes.has(g)) { io.err.w(`fatal: Le groupe « ${g} » existe déjà.\n`); return 1; }
    this.creerGroupe(g, o.has('system')); this.majFichiers();
    io.out.w(`info: Ajout du groupe « ${g} » (GID ${this.groupes.get(g)!.gid}) ...\n`);
  }
  c_groupadd(a: string[], io: Io) {
    if (!this.admin(io, 'groupadd', REFUS)) return 1;
    const { o, r } = opts(a, 'g'), g = r[0];
    if (!g || !this.valide(io, 'groupadd', g)) return 1;
    if (this.groupes.has(g)) { io.err.w(`groupadd : le groupe « ${g} » existe déjà\n`); return 9; }
    this.creerGroupe(g, o.has('r')); if (o.get('g')) this.groupes.get(g)!.gid = +o.get('g')!;
    this.majFichiers();
  }
  private oterGroupe(nom: string, g: string, io: Io) {
    const gr = this.groupes.get(g);
    if (!gr) { io.err.w(`${nom} : le groupe « ${g} » n'existe pas\n`); return 6; }
    for (const [l, c] of this.comptes) if (c.gid === gr.gid) { io.err.w(`${nom} : impossible de supprimer le groupe primaire de l'utilisateur « ${l} »\n`); return 8; }
    this.groupes.delete(g); this.majFichiers(); return 0;
  }
  c_groupdel(a: string[], io: Io) { return this.admin(io, 'groupdel', REFUS) ? this.oterGroupe('groupdel', a[0], io) : 1; }
  c_delgroup(a: string[], io: Io) {
    if (!this.admin(io, 'delgroup', "Seul le superutilisateur est autorisé à supprimer un utilisateur ou un groupe du système")) return 1;
    if (a.length > 1) return this.c_deluser(a, io);
    const r = this.oterGroupe('delgroup', a[0], io); if (!r) io.out.w(`info: Suppression du groupe « ${a[0]} » ...\n`); return r;
  }
  c_usermod(a: string[], io: Io) {
    if (!this.admin(io, 'usermod', REFUS)) return 1;
    const { o, r } = opts(a, 'Ggldscmu'.replace('m', '')), l = r[0], c = this.comptes.get(l);
    if (!c) { io.err.w(`usermod : l'utilisateur « ${l} » n'existe pas\n`); return 6; }
    const sec = o.get('G')?.split(',').filter(Boolean);
    for (const x of [o.get('g'), ...(sec ?? [])]) if (x && !this.groupes.has(x)) { io.err.w(`usermod : le groupe « ${x} » n'existe pas\n`); return 6; }
    if (sec) { if (!o.has('a')) for (const g of this.groupes.values()) g.membres = g.membres.filter((x) => x !== l); for (const x of sec) this.membre(l, x); }
    if (o.get('g')) c.gid = this.groupes.get(o.get('g')!)!.gid;
    if (o.get('s')) c.shell = o.get('s')!;
    if (o.get('c')) c.gecos = o.get('c')!;
    if (o.get('d')) { const v = c.home; c.home = o.get('d')!; if (o.has('m')) { const n = this.brut(v); const i = v.lastIndexOf('/'), j = c.home.lastIndexOf('/'); if (n) { this.brut(v.slice(0, i) || '/')?.e.delete(v.slice(i + 1)); this.creerChemin(c.home.slice(0, j)).e.set(c.home.slice(j + 1), n); } } }
    if (o.has('L') && !c.mdp.startsWith('!')) c.mdp = '!' + c.mdp;
    if (o.has('U')) c.mdp = c.mdp.replace(/^!/, '');
    const nv = o.get('l');
    if (nv) { this.comptes.delete(l); this.comptes.set(nv, c); for (const g of this.groupes.values()) g.membres = g.membres.map((x) => (x === l ? nv : x)); const ren = (n: Noeud) => { if (n.u === l) n.u = nv; for (const x of n.e.values()) ren(x); }; ren(this.racine); }
    this.majFichiers();
  }
  c_gpasswd(a: string[], io: Io) {
    if (!this.admin(io, 'gpasswd', REFUS)) return 1;
    const { o, r } = opts(a, 'ad'), g = this.groupes.get(r[0]);
    if (!g) { io.err.w(`gpasswd : le groupe « ${r[0]} » n'existe pas\n`); return 1; }
    const l = (o.get('a') ?? o.get('d'))!;
    if (!this.comptes.has(l)) { io.err.w(`gpasswd : l'utilisateur « ${l} » n'existe pas\n`); return 1; }
    if (o.has('a')) { this.membre(l, r[0]); io.out.w(`Ajout de l'utilisateur ${l} au groupe ${r[0]}\n`); }
    else { g.membres = g.membres.filter((x) => x !== l); io.out.w(`Suppression de l'utilisateur ${l} du groupe ${r[0]}\n`); }
    this.majFichiers();
  }
  c_passwd(a: string[], io: Io) {
    const { o, r } = opts(a), l = r[0] ?? this.s.user, c = this.comptes.get(l);
    if (!c) { io.err.w(`passwd : l'utilisateur « ${l} » n'existe pas\n`); return 1; }
    if (this.s.user !== 'root' && (l !== this.s.user || o.has('l') || o.has('u') || o.has('d'))) { io.err.w('passwd : Permission refusée.\n'); return 1; }
    if (o.has('S')) { io.out.w(`${l} ${c.mdp === '' ? 'NP' : /^[!*]/.test(c.mdp) ? 'L' : 'P'} 2026-09-18 0 99999 7 -1\n`); return; }
    if (o.has('l')) { if (!c.mdp.startsWith('!')) c.mdp = '!' + c.mdp; io.out.w('passwd : mot de passe modifié.\n'); }
    else if (o.has('u')) {
      if (c.mdp === '!') { io.err.w('passwd : déverrouiller le mot de passe donnerait un compte sans mot de passe.\n'); return 3; }
      c.mdp = c.mdp.replace(/^!/, ''); io.out.w('passwd : mot de passe modifié.\n');
    } else if (o.has('d')) { c.mdp = ''; io.out.w('passwd : mot de passe modifié.\n'); }
    else { c.mdp = '$y$j9T$nv' + l.slice(0, 3); io.out.w('Nouveau mot de passe : (saisi dans le simulateur)\nRetapez le nouveau mot de passe : (saisi)\npasswd : mot de passe mis à jour avec succès\n'); }
    this.majFichiers();
  }
  c_chsh(a: string[], io: Io) {
    const { o, r } = opts(a, 's'), l = r[0] ?? this.s.user, c = this.comptes.get(l);
    if (!c) { io.err.w(`chsh : l'utilisateur « ${l} » n'existe pas\n`); return 1; }
    if (l !== this.s.user && this.s.user !== 'root') { io.err.w(`chsh : vous ne pouvez pas changer l'interpréteur de « ${l} »\n`); return 1; }
    if (o.get('s')) { c.shell = o.get('s')!; this.majFichiers(); }
  }
  c_chfn(a: string[], io: Io) {
    const { o, r } = opts(a, 'frwh'), l = r[0] ?? this.s.user, c = this.comptes.get(l);
    if (!c) { io.err.w(`chfn : l'utilisateur « ${l} » n'existe pas\n`); return 1; }
    if (l !== this.s.user && this.s.user !== 'root') { io.err.w(`chfn : ${REFUS}\n`); return 1; }
    const p = c.gecos.split(','); while (p.length < 4) p.push('');
    ['f', 'r', 'w', 'h'].forEach((k, i) => { if (o.has(k)) p[i] = o.get(k)!; });
    c.gecos = p.join(','); this.majFichiers();
  }
  c_getent(a: string[], io: Io) {
    const base = { passwd: '/etc/passwd', group: '/etc/group', shadow: '/etc/shadow' }[a[0]];
    if (!base) { io.err.w(`Base de données inconnue : ${a[0]}\n`); return 1; }
    let c: string; try { c = this.ouvrirLecture(base); } catch { return 2; }
    const l = lignes(c).filter((x) => !a[1] || x.split(':')[0] === a[1] || x.split(':')[2] === a[1]);
    l.forEach((x) => io.out.w(x + '\n')); return l.length ? 0 : 2;
  }
  c_grpck() {}

  // Filtres
  private teteQueue(nom: 'head' | 'tail', a: string[], io: Io) {
    a = a.flatMap((x) => (/^-\d+$/.test(x) ? ['-n', x.slice(1)] : [x]));
    const { o, r } = opts(a, 'nc');
    const n = o.get('n') ?? '10', c = o.get('c');
    const fs = this.lire(nom, r, io);
    fs.forEach((f, i) => {
      if ((r.length > 1 && !o.has('q')) || o.has('v')) io.out.w(`${i ? '\n' : ''}==> ${f.nom} <==\n`);
      if (c) { io.out.w(nom === 'head' ? f.c.slice(0, +c) : f.c.slice(-+c)); return; }
      const l = lignes(f.c);
      const k = parseInt(n.replace('+', ''), 10);
      if (!/^[+-]?\d+$/.test(n)) throw new Erreur(`nombre de lignes incorrect: « ${n} »`);
      let s: string[];
      if (nom === 'head') s = k < 0 ? l.slice(0, Math.max(0, l.length + k)) : l.slice(0, k);
      else s = n.startsWith('+') ? l.slice(Math.max(0, k - 1)) : Math.abs(k) ? l.slice(-Math.abs(k)) : [];
      io.out.w(s.map((x) => x + '\n').join(''));
    });
    return this.fin();
  }
  c_head(a: string[], io: Io) { return this.teteQueue('head', a, io); }
  c_tail(a: string[], io: Io) { return this.teteQueue('tail', a.filter((x) => x !== '-f'), io); }
  c_wc(a: string[], io: Io) {
    const { o, r } = opts(a);
    const cols = (['l', 'w', 'm', 'c', 'L'] as const).filter((k) => o.has(k));
    const sel = cols.length ? cols : (['l', 'w', 'c'] as const);
    const fs = this.lire('wc', r, io);
    const calc = (c: string) => ({ l: (c.match(/\n/g) ?? []).length, w: c.split(/\s+/).filter(Boolean).length, m: [...c].length, c: octets(c), L: Math.max(0, ...lignes(c).map((x) => [...x].length)) });
    const res = fs.map((f) => ({ nom: f.nom, v: calc(f.c) }));
    if (res.length > 1) { const t = { l: 0, w: 0, m: 0, c: 0, L: 0 }; for (const x of res) { for (const k of ['l', 'w', 'm', 'c'] as const) t[k] += x.v[k]; t.L = Math.max(t.L, x.v.L); } res.push({ nom: 'total', v: t }); }
    const seul = sel.length === 1 && res.length === 1;
    const w = seul ? 0 : !r.length ? 7 : Math.max(...res.flatMap((x) => sel.map((k) => String(x.v[k]).length)));
    for (const x of res) io.out.w(sel.map((k) => String(x.v[k]).padStart(w)).join(' ') + (x.nom ? ' ' + x.nom : '') + '\n');
    return this.fin();
  }
  c_sort(a: string[], io: Io) {
    const { o, r } = opts(a, 'tko');
    const sep = o.get('t'), k = o.get('k')?.match(/^(\d+)(?:,(\d+))?([nr]*)/);
    const cle = (l: string) => { if (!k) return l; const ch = sep ? l.split(sep) : l.trim().split(/\s+/); return ch.slice(+k[1] - 1, k[2] ? +k[2] : undefined).join(sep ?? ' '); };
    const num = o.has('n') || k?.[3].includes('n');
    const cmp = (x: string, y: string) => (num ? (parseFloat(cle(x)) || 0) - (parseFloat(cle(y)) || 0) : o.has('h') ? taillH(cle(x)) - taillH(cle(y)) : o.has('f') ? motsLs.compare(cle(x).toLowerCase(), cle(y).toLowerCase()) : motsLs.compare(cle(x), cle(y))) || motsLs.compare(x, y);
    let l = this.lire('sort', r, io).flatMap((f) => lignes(f.c)).sort(cmp);
    if (o.has('r') || k?.[3].includes('r')) l.reverse();
    if (o.has('u')) l = l.filter((x, i) => !i || cle(x) !== cle(l[i - 1]));
    io.out.w(l.map((x) => x + '\n').join(''));
    return this.fin();
  }
  c_uniq(a: string[], io: Io) {
    const { o, r } = opts(a); const g: [string, number][] = [];
    const egal = (x: string, y: string) => (o.has('i') ? x.toLowerCase() === y.toLowerCase() : x === y);
    for (const l of lignes(this.lire('uniq', r.slice(0, 1), io)[0]?.c ?? '')) { const d = g[g.length - 1]; if (d && egal(d[0], l)) d[1]++; else g.push([l, 1]); }
    io.out.w(g.filter(([, n]) => (o.has('d') ? n > 1 : o.has('u') ? n === 1 : true)).map(([l, n]) => (o.has('c') ? String(n).padStart(7) + ' ' : '') + l + '\n').join(''));
    return this.fin();
  }
  c_cut(a: string[], io: Io) {
    const { o, r } = opts(a, 'dfcb', ['output-delimiter']);
    const liste = o.get('f') ?? o.get('c') ?? o.get('b');
    if (!liste) { io.err.w("cut: vous devez indiquer une liste d'octets, de caractères ou de champs\n"); return 1; }
    const d = o.get('d') ?? '\t';
    if ([...d].length !== 1) { io.err.w('cut: le délimiteur doit être un caractère unique\n'); return 1; }
    const plages = liste.split(',').map((p) => { const m = p.match(/^(\d*)(-?)(\d*)$/); if (!m || p === '' || p === '-') throw new Erreur('valeur de champ incorrecte « ' + p + ' »'); return [m[1] ? +m[1] : 1, m[2] ? (m[3] ? +m[3] : Infinity) : +m[1]]; });
    const garde = (i: number) => plages.some(([x, y]) => i >= x && i <= y);
    for (const f of this.lire('cut', r, io)) for (const l of lignes(f.c)) {
      if (o.has('f')) {
        if (!l.includes(d)) { if (!o.has('s')) io.out.w(l + '\n'); continue; }
        io.out.w(l.split(d).filter((_, i) => garde(i + 1)).join(o.get('output-delimiter') ?? d) + '\n');
      } else io.out.w([...l].filter((_, i) => garde(i + 1)).join('') + '\n');
    }
    return this.fin();
  }
  c_tr(a: string[], io: Io) {
    const { o, r } = opts(a);
    const ens = (s = '') => { const t = [...echap(s).replace(/\[:(\w+):\]/g, (_, c) => ({ lower: 'a-z', upper: 'A-Z', digit: '0-9', alpha: 'A-Za-z', alnum: 'A-Za-z0-9', space: ' \t\n', blank: ' \t', punct: '!"#$%&\'()*+,./:;<=>?@[]^_`{|}~' } as any)[c] ?? '')]; const l: string[] = []; for (let i = 0; i < t.length; i++) { if (t[i + 1] === '-' && t[i + 2] && t[i] < t[i + 2]) { for (let c = t[i].charCodeAt(0); c <= t[i + 2].charCodeAt(0); c++) l.push(String.fromCharCode(c)); i += 2; } else l.push(t[i]); } return l; };
    const A = ens(r[0]), B = ens(r[1]), comp = o.has('c') || o.has('C');
    let t = [...this.entree(io)];
    const dans = (c: string, e: string[]) => e.includes(c);
    if (o.has('d')) t = t.filter((c) => dans(c, A) === comp);
    else if (B.length) t = t.map((c) => (comp ? (dans(c, A) ? c : B[B.length - 1]) : dans(c, A) ? B[Math.min(A.lastIndexOf(c), B.length - 1)] : c));
    if (o.has('s')) { const S = B.length && !comp ? B : A; t = t.filter((c, i) => !(i && c === t[i - 1] && dans(c, S) !== (comp && !B.length))); }
    io.out.w(t.join(''));
  }
  c_grep(a: string[], io: Io) {
    const { o, r } = opts(a, 'em');
    const p = o.get('e') ?? r.shift();
    if (p === undefined) { io.err.w('Utilisation : grep [OPTION]… MOTIFS [FICHIER]…\n'); return 2; }
    let src = o.has('F') ? p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : bre(p, o.has('E') || o.has('P'));
    if (o.has('w')) src = `(?<!\\w)(?:${src})(?!\\w)`; if (o.has('x')) src = `^(?:${src})$`;
    let re: RegExp; try { re = new RegExp(src, o.has('i') ? 'gi' : 'g'); } catch { io.err.w('grep: expression rationnelle incorrecte\n'); return 2; }
    const rec = o.has('r') || o.has('R');
    let fichiers = r;
    if (rec) { fichiers = []; this.parcourir('grep', r.length ? r : ['.'], true, io, (n, q) => { if (n.t === 'f') fichiers.push(q); }); this.rate = false; }
    let vu = false;
    for (const f of rec && !fichiers.length ? [] : this.lire('grep', fichiers, io)) {
      const pre = (fichiers.length > 1 || rec) && !o.has('h') ? f.nom + ':' : o.has('H') ? f.nom + ':' : '';
      const l = lignes(f.c).map((x, i) => [x, i + 1] as const).filter(([x]) => { re.lastIndex = 0; return re.test(x) !== o.has('v'); });
      if (l.length) vu = true;
      if (o.has('q')) continue;
      if (o.has('l')) { if (l.length) io.out.w(f.nom + '\n'); } else if (o.has('c')) io.out.w(pre + l.length + '\n');
      else for (const [x, i] of l) { const n = pre + (o.has('n') ? i + ':' : ''); if (o.has('o') && !o.has('v')) (x.match(re) ?? []).forEach((m) => io.out.w(n + m + '\n')); else io.out.w(n + x + '\n'); }
    }
    this.rate = false;
    return vu ? 0 : 1;
  }
  c_tee(a: string[], io: Io) {
    const { o, r } = opts(a), t = this.entree(io); io.out.w(t);
    for (const p of r) try { this.ouvrirEcriture(p, o.has('a')).w(t); } catch (e) { if (!(e instanceof Erreur)) throw e; io.err.w(`tee: ${p}: ${e.message}\n`); this.rate = true; }
    return this.fin();
  }
  c_nl(a: string[], io: Io) { return this.c_cat(['-b', ...a.filter((x) => !x.startsWith('-'))], io); }
  c_tac(a: string[], io: Io) { for (const f of this.lire('tac', a, io)) io.out.w(lignes(f.c).reverse().map((x) => x + '\n').join('')); return this.fin(); }
  c_rev(a: string[], io: Io) { for (const f of this.lire('rev', a, io)) io.out.w(lignes(f.c).map((x) => [...x].reverse().join('') + '\n').join('')); return this.fin(); }
  c_seq(a: string[], io: Io) {
    const s = a[0] === '-s' ? a.splice(0, 2)[1] : '\n';
    const n = a.map(Number), [d, p, f] = n.length === 1 ? [1, 1, n[0]] : n.length === 2 ? [n[0], 1, n[1]] : n;
    const l: number[] = []; for (let i = d; p > 0 ? i <= f : i >= f; i += p) { l.push(i); if (l.length > 2000 || !p) break; }
    if (l.length) io.out.w(l.join(s) + '\n');
  }

  // Divers
  c_tty(_: string[], io: Io) { io.out.w(io.in === null ? '/dev/pts/0\n' : "n'est pas un tty\n"); return io.in === null ? 0 : 1; }
  c_hostname(a: string[], io: Io) { io.out.w(this.host + '\n'); }
  c_uname(a: string[], io: Io) { io.out.w(a.includes('-a') ? `Linux ${this.host} 6.12.0-amd64 #1 SMP PREEMPT_DYNAMIC Debian x86_64 GNU/Linux\n` : a.includes('-r') ? '6.12.0-amd64\n' : 'Linux\n'); }
  c_date(a: string[], io: Io) {
    const d = new Date(), p = (n: number) => String(n).padStart(2, '0');
    if (a[0]?.startsWith('+')) io.out.w(a[0].slice(1).replace(/%([YmdHMSyFTjAB])/g, (_, k) => ({ Y: String(d.getFullYear()), y: String(d.getFullYear()).slice(2), m: p(d.getMonth() + 1), d: p(d.getDate()), H: p(d.getHours()), M: p(d.getMinutes()), S: p(d.getSeconds()), F: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, T: `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`, A: d.toLocaleDateString('fr-FR', { weekday: 'long' }), B: d.toLocaleDateString('fr-FR', { month: 'long' }), j: '336' } as any)[k]) + '\n');
    else io.out.w(`${d.toLocaleDateString('fr-FR', { weekday: 'short' })} ${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} CET\n`);
  }
  c_basename(a: string[], io: Io) { let b = (a[0] ?? '').replace(/\/+$/, '').split('/').pop()!; if (a[1] && b.endsWith(a[1])) b = b.slice(0, -a[1].length); io.out.w(b + '\n'); }
  c_dirname(a: string[], io: Io) { const b = (a[0] ?? '').replace(/\/+$/, ''); io.out.w((b.includes('/') ? b.slice(0, b.lastIndexOf('/')) || '/' : '.') + '\n'); }
  c_true() { return 0; }
  c_false() { return 1; }
  c_sleep(a: string[]) { this.pas += 1500 * (parseFloat(a[0]) || 0); if (this.pas > 30000) throw new Stop(); }
  c_bg() {} c_fg() {} c_jobs() {} c_shopt() {}
  c_set(a: string[], io: Io) {
    if (a[0] === '-x' || a[0] === '+x') { this.s.trace = a[0] === '-x'; return; }
    if (a[0] === '--') { this.s.args = a.slice(1); return; }
    if (a[0]?.match(/^[-+]/)) return;
    for (const k of Object.keys(this.s.env).sort()) io.out.w(`${k}=${this.s.env[k]}\n`);
  }
  c_env(_: string[], io: Io) { for (const k of this.s.exp) if (this.s.env[k] !== undefined) io.out.w(`${k}=${k === 'PWD' ? this.s.cwd : this.s.env[k]}\n`); }
  c_export(_: string[], io: Io) { for (const k of [...this.s.exp].sort()) if (this.s.env[k] !== undefined) io.out.w(`declare -x ${k}="${this.s.env[k]}"\n`); }
  c_unset(a: string[]) {
    for (const x of a) {
      const m = x.match(/^(\w+)\[(.+)\]$/);
      if (m) { const t = this.s.tab[m[1]]; if (t) t.m.delete(t.a ? this.developper(m[2], false).join('') : String(this.calculer(m[2]))); continue; }
      if (x === '-f' || x === '-v') continue;
      delete this.s.env[x]; delete this.s.tab[x]; delete this.s.fn[x]; this.s.exp = this.s.exp.filter((k) => k !== x);
    }
  }
  c_alias(a: string[], io: Io) {
    if (!a.length) { for (const [k, v] of Object.entries(this.alias)) io.out.w(`alias ${k}='${v}'\n`); return; }
    for (const x of a) { const i = x.indexOf('='); if (i > 0) this.alias[x.slice(0, i)] = x.slice(i + 1); else if (this.alias[x]) io.out.w(`alias ${x}='${this.alias[x]}'\n`); else { io.err.w(`${this.pre}: alias: ${x} : non trouvé\n`); this.rate = true; } }
    return this.fin();
  }
  c_unalias(a: string[], io: Io) { for (const x of a) { if (!this.alias[x]) { io.err.w(`${this.pre}: unalias: ${x} : non trouvé\n`); this.rate = true; } delete this.alias[x]; } return this.fin(); }
  c_history(a: string[], io: Io) {
    if (a[0] === '-c') { this.historique = []; return; }
    const n = a[0] ? +a[0] : Infinity, d = Math.max(0, this.historique.length - n);
    this.historique.slice(d).forEach((l, i) => io.out.w(`${String(d + i + 1).padStart(5)}  ${l}\n`));
  }
  c_type(a: string[], io: Io) {
    const { o, r } = opts(a);
    for (const n of r) {
      const l: [string, string][] = [];
      if (this.alias[n] && !o.has('P')) l.push(['alias', `${n} est un alias vers « ${this.alias[n]} »`]);
      if (this.s.fn[n]) l.push(['function', `${n} est une fonction`]);
      if (INTERNES.includes(n)) l.push(['builtin', `${n} est une primitive du shell`]);
      for (const d of (this.variable('PATH')).split(':')) { const v = this.voir(d + '/' + n); if (v.n?.t === 'f' && this.peut(v.n, 1)) l.push(['file', `${n} est ${d}/${n}`]); }
      if (o.has('P') || o.has('p')) { const f = l.find(([t]) => t === 'file'); if (f && (o.has('P') || l[0][0] === 'file')) io.out.w(f[1].split(' est ')[1] + '\n'); else this.rate = true; continue; }
      if (!l.length && !o.has('t')) { io.err.w(`${this.pre}: type: ${n} : non trouvé\n`); this.rate = true; }
      for (const [t, x] of o.has('a') ? l : l.slice(0, 1)) io.out.w((o.has('t') ? t : x) + '\n');
    }
    return this.fin();
  }
  c_which(a: string[], io: Io) { for (const n of opts(a).r) { const p = this.localiser(n); if (p) io.out.w(p + '\n'); else this.rate = true; } return this.fin(); }
  c_help(a: string[], io: Io) {
    if (a[0] === '-s' && a[1] && AIDE[a[1]]) { io.out.w(AIDE[a[1]].split(' : ')[0] + '\n'); return; }
    if (a[0]) { if (AIDE[a[0]]) { io.out.w(`${a[0]}: ${AIDE[a[0]]}\n`); return; } if (INTERNES.includes(a[0])) { io.out.w(`${a[0]} : commande interne de bash\n`); return; } io.err.w(`${this.pre}: help: aucune rubrique d'aide ne correspond à « ${a[0]} ». Essayez « man ${a[0]} ».\n`); return 1; }
    io.out.w(`Commandes internes : ${INTERNES.filter((x) => x !== '.').join(' ')}\nCommandes externes : ${EXTERNES.join(' ')}\nAdministration (root) : ${ADMIN.join(' ')}\nAussi : clear, | > >> < 2> 2>&1 && || ; * ? [ ] $VAR $(…)\n`);
  }
  c_man(a: string[], io: Io) {
    const n = a[a.length - 1];
    if (!n) { io.err.w('Quelle page de manuel voulez-vous ?\n'); return 1; }
    const x = MANUEL[n] ?? (AIDE[n] ? AIDE[n] : undefined);
    if (!x) { io.err.w(`Aucune entrée de manuel pour ${n}\n`); return 16; }
    io.out.w(`${n.toUpperCase()}(1)  —  résumé\n    ${x}\n`);
  }
  c_find(a: string[], io: Io) {
    const ch: string[] = []; while (a.length && !/^[-(!]/.test(a[0])) ch.push(a.shift()!);
    const tests: ((n: Noeud, p: string) => boolean)[] = []; let faire: ((p: string) => void) | null = null; const groupe: string[] = []; let fin: (() => void) | null = null, prof = Infinity;
    for (let i = 0; i < a.length; i++) {
      const v = a[i + 1];
      switch (a[i]) {
        case '-name': { const re = this.motif(v); tests.push((_, p) => re.test(p.split('/').pop()!)); i++; break; }
        case '-iname': { const re = new RegExp(this.motif(v).source, 'isu'); tests.push((_, p) => re.test(p.split('/').pop()!)); i++; break; }
        case '-type': tests.push((n) => n.t === v); i++; break;
        case '-user': tests.push((n) => n.u === v); i++; break;
        case '-group': tests.push((n) => n.g === v); i++; break;
        case '-empty': tests.push((n) => (n.t === 'd' ? !n.e.size : !n.c)); break;
        case '-perm': { const s = v.replace(/^[-/]/, ''), b = parseInt(s, 8); tests.push((n) => (v[0] === '-' ? (n.m & b) === b : v[0] === '/' ? (n.m & b) !== 0 : n.m === b)); i++; break; }
        case '-maxdepth': prof = +v; i++; break;
        case '-print': break;
        case '-exec': {
          const f = a.findIndex((x, k) => k > i && (x === ';' || x === '+')); if (f < 0) { io.err.w('find: argument manquant pour « -exec »\n'); return 1; }
          const cmd = a.slice(i + 1, f);
          if (a[f] === ';') faire = (p) => { this.commande(cmd.map((x) => x.replace('{}', p)), io); };
          else { faire = (p) => { groupe.push(p); }; fin = () => { if (groupe.length) this.commande(cmd.flatMap((x) => (x === '{}' ? groupe : [x])), io); }; }
          i = f; break;
        }
        default: io.err.w(`find: option « ${a[i]} » non gérée dans ce simulateur\n`); return 1;
      }
    }
    const aller = (n: Noeud, p: string, d: number) => {
      if (tests.every((t) => t(n, p))) faire ? faire(p) : io.out.w(p + '\n');
      if (n.t !== 'd' || d >= prof) return;
      if (!this.peut(n, 5)) { io.err.w(`find: « ${p} »: ${REFUS}\n`); this.rate = true; return; }
      for (const [k, x] of [...n.e].sort((s, t) => motsLs.compare(s[0], t[0]))) aller(x, p.replace(/\/$/, '') + '/' + k, d + 1);
    };
    for (const p of ch.length ? ch : ['.']) { const v = this.voir(p); if (!v.n) { io.err.w(`find: « ${p} »: ${v.err}\n`); this.rate = true; } else aller(v.n, p, 0); }
    fin?.();
    return this.fin();
  }
  c_du(a: string[], io: Io) {
    const { o, r } = opts(a), b = o.has('b');
    const fmtT = (n: number) => (o.has('h') ? humain(n) : b ? String(n) : String(Math.ceil(n / 1024)));
    const calc = (n: Noeud, p: string, haut: boolean): number => {
      let t = b ? this.taille(n) : blocs(n, this.taille(n)) * 1024;
      if (n.t === 'd') { if (!this.peut(n, 5)) { io.err.w(`du: impossible de lire le répertoire '${p}': ${REFUS}\n`); this.rate = true; } else for (const [k, x] of n.e) t += calc(x, p.replace(/\/$/, '') + '/' + k, false); }
      if (haut || (!o.has('s') && (n.t === 'd' || o.has('a')))) io.out.w(`${fmtT(t)}\t${p}\n`);
      return t;
    };
    let total = 0;
    for (const p of r.length ? r : ['.']) { const v = this.voir(p); if (!v.n) { io.err.w(`du: impossible d'accéder à '${p}': ${v.err}\n`); this.rate = true; } else total += calc(v.n, p, true); }
    if (o.has('c')) io.out.w(`${fmtT(total)}\ttotal\n`);
    return this.fin();
  }
  /** df [-h | -H] [fichier…] : les tailles viennent de MONTAGES (blocs de 1 Kio). */
  c_df(a: string[], io: Io) {
    const { o, r } = opts(a);
    const lisible = o.has('h') || o.has('H');
    const fmt = (k: number) => (!lisible ? String(k) : !k ? '0' : o.has('H') ? humainSI(k * 1024) : humain(k * 1024));
    let lignes = MONTAGES.filter((m) => m.blocs);
    if (r.length) {
      lignes = [];
      for (const p of r) {
        const v = this.voir(p);
        if (!v.n) { io.err.w(`df: ${p}: ${v.err}\n`); this.rate = true; continue; }
        const abs = this.absolu(p);
        lignes.push(MONTAGES.filter((m) => m.blocs && (m.point === '/' || abs === m.point || abs.startsWith(m.point + '/'))).sort((x, y) => y.point.length - x.point.length)[0]);
      }
      if (!lignes.length) return this.fin();
    }
    const t = [lisible ? ['Sys. de fichiers', 'Taille', 'Utilisé', 'Dispo', 'Uti%', 'Monté sur'] : ['Sys. de fichiers', 'blocs de 1K', 'Utilisé', 'Disponible', 'Uti%', 'Monté sur']];
    for (const m of lignes) t.push([m.fs, fmt(m.blocs), fmt(m.util), fmt(m.dispo), Math.ceil((m.util * 100) / (m.util + m.dispo)) + '%', m.point]);
    const w = [0, 1, 2, 3, 4].map((i) => Math.max(...t.map((x) => x[i].length)));
    io.out.w(t.map((x) => x.map((c, i) => (i === 0 ? c.padEnd(w[0]) : i === 5 ? c : c.padStart(w[i]))).join(' ') + '\n').join(''));
    return this.fin();
  }
  /** lsblk [-f] : le disque de la VM (voir DISQUE). */
  c_lsblk(a: string[], io: Io) {
    const f = opts(a).o.has('f');
    const t = [f ? ['NAME', 'FSTYPE', 'FSVER', 'UUID', 'FSAVAIL', 'FSUSE%', 'MOUNTPOINTS'] : ['NAME', 'MAJ:MIN', 'RM', 'SIZE', 'RO', 'TYPE', 'MOUNTPOINTS']];
    DISQUE.forEach((d, i) => {
      const nom = !d.part ? d.nom : (DISQUE[i + 1]?.part ? '├─' : '└─') + d.nom;
      t.push(f ? [nom, d.fs ?? '', d.fsver ?? '', d.uuid ?? '', d.libre ?? '', d.uti ?? '', d.point ?? ''] : [nom, `${String(d.maj).padStart(3)}:${String(d.min).padEnd(3)}`, d.nom.startsWith('sr') ? '1' : '0', d.taille, '0', d.type, d.point ?? '']);
    });
    const n = t[0].length, w = t[0].map((_, i) => Math.max(...t.map((x) => [...x[i]].length)));
    const droite = f ? [4, 5] : [2, 3, 4];
    io.out.w(t.map((x) => x.map((c, i) => (i === n - 1 ? c : droite.includes(i) ? c.padStart(w[i]) : c + ' '.repeat(w[i] - [...c].length))).join(' ').trimEnd() + '\n').join(''));
  }
  /** mount sans argument (ou avec -t type) : les montages en cours. Monter pour de vrai n'est pas simulé. */
  c_mount(a: string[], io: Io) {
    const { o, r } = opts(a, 't');
    if (r.length) { io.err.w(this.s.user === 'root' ? "mount: le montage d'un autre support n'est pas simulé ici\n" : 'mount: seul root peut monter un système de fichiers\n'); return 32; }
    const types = o.get('t')?.split(',');
    for (const m of MONTAGES) if (!types || types.includes(m.type)) io.out.w(`${m.fs} on ${m.point} type ${m.type} (${m.opts})\n`);
  }
  c_umount(a: string[], io: Io) {
    const r = opts(a).r;
    if (!r.length) { io.err.w('umount: opérande manquant\n'); return 1; }
    io.err.w(this.s.user === 'root' ? `umount: ${r[0]}: cible occupée (démontage non simulé ici)\n` : 'umount: seul root peut démonter un système de fichiers\n');
    return 32;
  }
}

/** Disque de la VM : 20 Gio, partitionné par l'installateur Debian (table MBR : une primaire, une étendue, une logique pour le swap). */
const DISQUE: { nom: string; maj: number; min: number; blocs: number; taille: string; type: string; part?: boolean; point?: string; fs?: string; fsver?: string; uuid?: string; libre?: string; uti?: string }[] = [
  { nom: 'sda', maj: 8, min: 0, blocs: 20971520, taille: '20G', type: 'disk' },
  { nom: 'sda1', maj: 8, min: 1, blocs: 19970048, taille: '19G', type: 'part', part: true, point: '/', fs: 'ext4', fsver: '1.0', uuid: 'd2f4b6a8-3c5e-4f70-9a1b-2c3d4e5f6a7b', libre: '12,4G', uti: '30%' },
  { nom: 'sda2', maj: 8, min: 2, blocs: 1, taille: '1K', type: 'part', part: true },
  { nom: 'sda5', maj: 8, min: 5, blocs: 998400, taille: '975M', type: 'part', part: true, point: '[SWAP]', fs: 'swap', fsver: '1', uuid: '7e8f9a0b-1c2d-4e3f-8a4b-5c6d7e8f9a0b' },
  { nom: 'sr0', maj: 11, min: 0, blocs: 1048575, taille: '1024M', type: 'rom' },
];
/** Montages en cours (mount, df). En blocs de 1 Kio ; blocs = 0 : système de fichiers virtuel, absent de df. ext4 réserve 5 % à root : dispo < blocs - util. */
const MONTAGES = [
  { fs: 'sysfs', point: '/sys', type: 'sysfs', opts: 'rw,nosuid,nodev,noexec,relatime', blocs: 0, util: 0, dispo: 0 },
  { fs: 'proc', point: '/proc', type: 'proc', opts: 'rw,nosuid,nodev,noexec,relatime', blocs: 0, util: 0, dispo: 0 },
  { fs: 'udev', point: '/dev', type: 'devtmpfs', opts: 'rw,nosuid,relatime,size=1976340k,nr_inodes=494085,mode=755,inode64', blocs: 1976340, util: 0, dispo: 1976340 },
  { fs: 'devpts', point: '/dev/pts', type: 'devpts', opts: 'rw,nosuid,noexec,relatime,gid=5,mode=620,ptmxmode=000', blocs: 0, util: 0, dispo: 0 },
  { fs: 'tmpfs', point: '/run', type: 'tmpfs', opts: 'rw,nosuid,nodev,noexec,relatime,size=401400k,mode=755,inode64', blocs: 401400, util: 1128, dispo: 400272 },
  { fs: '/dev/sda1', point: '/', type: 'ext4', opts: 'rw,relatime,errors=remount-ro', blocs: 19480400, util: 5452180, dispo: 13013420 },
  // Debian 13 garde /tmp en mémoire vive (vidé à chaque démarrage)
  { fs: 'tmpfs', point: '/tmp', type: 'tmpfs', opts: 'rw,nosuid,nodev,size=2007024k,nr_inodes=1048576,inode64', blocs: 2007024, util: 8, dispo: 2007016 },
];
/** Numéros majeur, mineur d'un fichier de périphérique (ls -l les affiche à la place de la taille). */
function numeros(chemin: string): string {
  const b = chemin.split('/').pop()!;
  const d = DISQUE.find((x) => x.nom === b);
  if (d) return `${d.maj}, ${d.min}`;
  return ({ null: '1, 3', zero: '1, 5', tty: '5, 0' } as Record<string, string>)[b] ?? (/^\d+$/.test(b) ? `136, ${b}` : '1, 3');
}

const MANUEL: Record<string, string> = {
  ls: 'ls [-l détails] [-a tout] [-A sauf . et ..] [-d le dossier lui-même] [-R récursif] [-S par taille] [-t par date] [-r inverse] [-h lisible] [fichier…]',
  cat: 'cat [-n numérote les lignes] [fichier…] : affiche et concatène',
  chmod: 'chmod [-R] mode fichier… : mode octal (640) ou symbolique (u+x,g-w,o=)',
  chown: 'chown [-R] [propriétaire][:groupe] fichier… : réservé à root (sauf :groupe)',
  chgrp: 'chgrp [-R] groupe fichier…', mkdir: 'mkdir [-p parents] [-m mode] dossier…', rmdir: 'rmdir dossier… (vides seulement)',
  rm: 'rm [-r récursif] [-f sans question] [-i confirmer] fichier…', cp: 'cp [-r récursif] [-p garde les droits] source… destination', mv: 'mv source… destination : déplace ou renomme',
  head: 'head [-n N | -n -N sauf les N dernières] [-q sans en-tête] [fichier…]', tail: 'tail [-n N | -n +N à partir de la ligne N] [-q] [fichier…]',
  wc: 'wc [-l lignes] [-w mots] [-c octets] [-m caractères] [-L plus longue ligne] [fichier…]', cut: "cut -d 'séparateur' -f champs | -c colonnes [fichier…]",
  tr: 'tr [-d supprime] [-s réduit les répétitions] ensemble1 [ensemble2]', sort: 'sort [-n numérique] [-r inverse] [-u sans doublon] [-t sép -k champ]', uniq: 'uniq [-c compte] [-d doublons] : lignes identiques consécutives',
  grep: 'grep [-i casse] [-v inverse] [-n numéros] [-c compte] [-r récursif] [-E étendu] motif [fichier…]', tee: 'tee [-a ajoute] fichier : écrit à l’écran et dans le fichier',
  adduser: 'adduser login : crée un compte complet ; adduser login groupe : ajoute au groupe', useradd: 'useradd [-m] [-s shell] [-g groupe] [-G groupes] login', passwd: 'passwd [-l verrouille] [-u déverrouille] [-S état] [login]',
  su: 'su [-] [login] : change de compte', sudo: 'sudo [-u login] commande', id: 'id [login] : uid, gid et groupes', umask: 'commande interne : help umask', touch: 'touch fichier… : crée un fichier vide ou met à jour la date',
  find: 'find dossier [-name motif] [-type f|d] [-user nom] [-perm mode] [-exec commande {} \\;]', less: 'less fichier : affiche page par page (q pour quitter)', man: 'man commande : affiche le manuel', stat: "stat [-c '%A %a %U:%G %n'] fichier",
  bash: 'bash : interpréteur de commandes GNU', du: 'du [-s total] [-h lisible] [-b octets] [dossier…]', df: 'df [-h] : occupation des volumes', deluser: 'deluser [--remove-home] login ; deluser login groupe', usermod: 'usermod [-aG groupes] [-g groupe] [-s shell] [-L] [-U] [-l nouveau] login',
};

// --- Analyse syntaxique -----------------------------------------------------------
/** Position du caractère fermant (quotes et imbrication respectées), ou -1. */
function fermant(s: string, d: number, o: string, f: string): number {
  let n = 0, q = '';
  for (let i = d; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && q !== "'") { i++; continue; }
    if (q) { if (c === q) q = ''; else if (q === '"' && c === '$' && (s[i + 1] === '(' || s[i + 1] === '{')) { const k = fermant(s, i + 1, s[i + 1], s[i + 1] === '(' ? ')' : '}'); if (k > 0) i = k; } continue; }
    if (c === "'" || c === '"') { q = c; continue; }
    if (c === o) n++; else if (c === f && --n === 0) return i;
  }
  return -1;
}
function decouper(t: string): Jeton[] {
  const r: Jeton[] = []; const docs: { j: Jeton; fin: string; tab: boolean }[] = [];
  let i = 0, n = 1;
  t = t.replace(/\r\n/g, (x) => x);
  while (i < t.length) {
    if (t[i] === '\n') {
      r.push({ op: '\n', n }); i++; n++;
      for (const d of docs.splice(0)) {
        let corps = '';
        for (;;) {
          if (i >= t.length) break;
          let f = t.indexOf('\n', i); if (f < 0) f = t.length;
          const l = t.slice(i, f); i = Math.min(t.length, f + 1); n++;
          if ((d.tab ? l.replace(/^\t+/, '') : l) === d.fin) break;
          corps += (d.tab ? l.replace(/^\t+/, '') : l) + '\n';
        }
        d.j.m = corps;
      }
      continue;
    }
    if (/[ \t]/.test(t[i])) { i++; continue; }
    if (t[i] === '\\' && t[i + 1] === '\n') { i += 2; n++; continue; }
    if (t[i] === '#') { while (i < t.length && t[i] !== '\n') i++; continue; }
    if (t.startsWith('((', i)) { const f = fermant(t, i, '(', ')'); if (f > 0 && t[f - 1] === ')') { r.push({ op: '((', m: t.slice(i + 2, f - 1), n }); n += (t.slice(i, f).match(/\n/g) ?? []).length; i = f + 1; continue; } }
    const op = t.slice(i).match(/^(&>>|&>|\d?>&|\d?>>|\d?>\||\d?>|<<<|<<-?|\d?<|;;|\|\||&&|[|;&()])/);
    const avantRegex = r[r.length - 1]?.m === '=~';
    if (op && !avantRegex) {
      i += op[0].length;
      if (op[0].startsWith('<<') && op[0] !== '<<<') {
        while (/[ \t]/.test(t[i] ?? '')) i++;
        const m = t.slice(i).match(/^('[^']*'|"[^"]*"|\\?[^\s;|&<>]+)/);
        if (!m) throw new Erreur('erreur de syntaxe près de « << »', n);
        i += m[0].length;
        const j: Jeton = { op: '<<', m: '', n, q: /['"\\]/.test(m[0]) };
        docs.push({ j, fin: m[0].replace(/['"\\]/g, ''), tab: op[0] === '<<-' }); r.push(j); continue;
      }
      r.push({ op: op[0], n }); continue;
    }
    let m = '', q = ''; const debut = n;
    for (; i < t.length; i++) {
      const c = t[i];
      if (c === '\n') { if (!q) break; n++; }
      if (q === "'") { m += c; if (c === "'") q = ''; continue; }
      if (c === '\\') { if (t[i + 1] === '\n') { i++; n++; continue; } m += c + (t[++i] ?? ''); continue; }
      if (c === '$' && (t[i + 1] === '(' || t[i + 1] === '{')) { const f = fermant(t, i + 1, t[i + 1], t[i + 1] === '(' ? ')' : '}'); if (f < 0) throw new Erreur(`fin de fichier inattendue : « ${t[i + 1] === '(' ? ')' : '}'} » manquante`, n); m += t.slice(i, f + 1); i = f; continue; }
      if (c === '`') { const f = t.indexOf('`', i + 1); if (f < 0) throw new Erreur('accent grave « ` » non fermé', n); m += t.slice(i, f + 1); i = f; continue; }
      if (q === '"') { m += c; if (c === '"') q = ''; continue; }
      if (c === "'" || c === '"') { q = c; m += c; continue; }
      if (c === '(' && /^[A-Za-z_]\w*\+?=$/.test(m)) { const f = fermant(t, i, '(', ')'); if (f < 0) throw new Erreur('« ) » manquante', n); const b = t.slice(i, f + 1); n += (b.match(/\n/g) ?? []).length; m += b; i = f; continue; }
      if (/[ \t]/.test(c) && /^[A-Za-z_]\w*\[[^\]]*$/.test(m) && /^[^\n]*?\]\+?=/.test(t.slice(i))) { m += c; continue; }
      if (/[ \t]/.test(c) || (/[|;&<>()]/.test(c) && !avantRegex)) break;
      m += c;
    }
    if (q) throw new Erreur(`fin de fichier inattendue : guillemet ${q} non fermé`, debut);
    r.push({ m, n: debut });
  }
  for (const d of docs) if (!d.j.m) d.j.m = '';
  return r;
}
const REDIR = /^(&>>?|\d?>&|\d?>>|\d?>\||\d?>|<<<|<<|\d?<)$/;
const RESERVES = ['then', 'elif', 'else', 'fi', 'do', 'done', 'esac', '}', 'in'];
class Analyse {
  i = 0;
  j: Jeton[];
  constructor(j: Jeton[]) { this.j = j; }
  get x() { return this.j[this.i]; }
  faux(): Erreur { const x = this.x; return x ? new Erreur(`erreur de syntaxe près du symbole inattendu « ${x.op === '\n' ? 'newline' : x.op ?? x.m} »`, x.n) : new Erreur('erreur de syntaxe : fin de fichier prématurée', this.j[this.j.length - 1]?.n); }
  sauts() { while (this.x?.op === '\n') this.i++; }
  mot(m: string) { if (this.x?.m !== m || this.x.op) throw this.faux(); this.i++; }
  attendre(m: string) { while (this.x?.op === '\n' || this.x?.op === ';') this.i++; this.mot(m); }
  liste(fin: string[]): Liste {
    const l: Liste = [];
    for (;;) {
      this.sauts();
      const x = this.x;
      if (!x || x.op === ')' || x.op === ';;' || (x.m !== undefined && !x.op && fin.includes(x.m))) break;
      if (x.op && x.op !== '(' && x.op !== '((' && !REDIR.test(x.op)) throw this.faux();
      if (x.m !== undefined && RESERVES.includes(x.m) && !x.op && x.m !== 'in') throw this.faux();
      let neg = false;
      while (this.x?.m === '!' && !this.x.op) { neg = !neg; this.i++; }
      const p = [this.commande()];
      while (this.x?.op === '|') { this.i++; this.sauts(); if (!this.x) throw this.faux(); p.push(this.commande()); }
      const op = this.x?.op;
      if (op && [';', '&&', '||', '&', '\n'].includes(op)) { this.i++; if (op === '&&' || op === '||') { this.sauts(); if (!this.x) throw this.faux(); } l.push({ p, neg, op: op === '\n' ? ';' : op }); if (op === ';' && this.x?.op === ';') throw this.faux(); } else { l.push({ p, neg, op: '' }); if (this.x && this.x.op !== ')' && this.x.op !== ';;') throw this.faux(); break; }
    }
    return l;
  }
  corps(fin: string[]): Liste { const l = this.liste(fin); if (!l.length) throw this.faux(); return l; }
  redirs(): Jeton[] {
    const r: Jeton[] = [];
    while (this.x?.op && REDIR.test(this.x.op)) { const o = this.j[this.i++]; if (o.op === '<<') { r.push(o); continue; } if (this.x?.m === undefined || this.x.op) throw this.faux(); r.push({ op: o.op, m: this.j[this.i++].m, n: o.n }); }
    return r;
  }
  commande(): Cmd {
    const x = this.x, n = x.n;
    const fin = (c: Partial<Cmd> & { k: Cmd['k'] }): Cmd => ({ n, ...c, r: this.redirs() });
    if (x.op === '((') { this.i++; return fin({ k: '((', e: [x.m!] }); }
    if (x.op === '(') { this.i++; const corps = this.corps([]); if (this.x?.op !== ')') throw this.faux(); this.i++; return fin({ k: '(', corps }); }
    if (!x.op) switch (x.m) {
      case '{': { this.i++; const corps = this.corps(['}']); this.mot('}'); return fin({ k: '{', corps }); }
      case '[[': {
        this.i++; const t: Jeton[] = [];
        while (this.x && !(this.x.m === ']]' && !this.x.op)) { if (this.x.op === ';') throw this.faux(); if (this.x.op !== '\n') t.push(this.x); this.i++; }
        if (!this.x) throw this.faux();
        this.i++;
        if (!t.length) throw new Erreur('erreur de syntaxe près de « ]] »', n);
        return fin({ k: '[[', t });
      }
      case 'if': {
        const br: [Liste, Liste][] = []; let sinon: Liste | undefined;
        do { this.i++; const c = this.corps(['then']); this.mot('then'); br.push([c, this.corps(['elif', 'else', 'fi'])]); } while (this.x?.m === 'elif');
        if (this.x?.m === 'else') { this.i++; sinon = this.corps(['fi']); }
        this.mot('fi'); return fin({ k: 'if', br, sinon });
      }
      case 'while': case 'until': { this.i++; const cond = this.corps(['do']); this.mot('do'); const corps = this.corps(['done']); this.mot('done'); return fin({ k: 'while', cond, corps, inv: x.m === 'until' }); }
      case 'for': {
        this.i++;
        if (this.x?.op === '((') {
          const e = this.j[this.i++].m!.split(';'); if (e.length !== 3) throw new Erreur('erreur de syntaxe : il faut trois termes dans for (( ; ; ))', n);
          this.attendre('do'); const corps = this.corps(['done']); this.mot('done'); return fin({ k: 'forc', e, corps });
        }
        const nom = this.x?.m; if (!nom || this.x!.op || !/^[A-Za-z_]\w*$/.test(nom)) throw this.faux();
        this.i++; this.sauts();
        let mots: string[] | null = null;
        if (this.x?.m === 'in') { this.i++; mots = []; while (this.x?.m !== undefined && !this.x.op) mots.push(this.j[this.i++].m!); if (this.x?.op !== ';' && this.x?.op !== '\n') throw this.faux(); }
        this.attendre('do'); const corps = this.corps(['done']); this.mot('done'); return fin({ k: 'for', nom, mots, corps });
      }
      case 'case': {
        this.i++; const nom = this.j[this.i++]?.m; if (nom === undefined) throw this.faux();
        this.sauts(); this.mot('in'); const cl: [string[], Liste][] = [];
        for (;;) {
          while (this.x?.op === '\n') this.i++;
          if (this.x?.m === 'esac') break;
          if (this.x?.op === '(') this.i++;
          const ms: string[] = [];
          for (;;) { if (this.x?.m === undefined || this.x.op) throw this.faux(); ms.push(this.j[this.i++].m!); if (this.x?.op === '|') { this.i++; continue; } break; }
          if (this.x?.op !== ')') throw this.faux(); this.i++;
          cl.push([ms, this.liste(['esac'])]);
          if (this.x?.op === ';;') this.i++; else { this.sauts(); if (this.x?.m !== 'esac') throw this.faux(); }
        }
        this.mot('esac'); return fin({ k: 'case', nom, cl });
      }
      case 'function': { this.i++; const nom = this.j[this.i++]?.m; if (this.x?.op === '(') { this.i++; if (this.x?.op !== ')') throw this.faux(); this.i++; } this.sauts(); if (!nom || !this.x) throw this.faux(); return { k: 'f', n, r: [], nom, corps: this.commande() }; }
    }
    if (!x.op && this.j[this.i + 1]?.op === '(' && this.j[this.i + 2]?.op === ')') { this.i += 3; this.sauts(); if (!this.x) throw this.faux(); return { k: 'f', n, r: [], nom: x.m, corps: this.commande() }; }
    const el: string[] = [], r: Jeton[] = [];
    while (this.x) { if (this.x.op && REDIR.test(this.x.op)) r.push(...this.redirs()); else if (this.x.m !== undefined && !this.x.op) el.push(this.j[this.i++].m!); else break; }
    if (!el.length && !r.length) throw this.faux();
    if (this.x?.op === '(' || this.x?.op === '((') throw this.faux();
    return { k: 's', n, el, r };
  }
}

// --- Outils --------------------------------------------------------------------
function opts(a: string[], avecValeur = '', longsAvecValeur: string[] = []): { o: Map<string, string>; r: string[] } {
  const o = new Map<string, string>(), r: string[] = [];
  const longs: Record<string, string> = { all: 'a', recursive: 'r', force: 'f', parents: 'p', number: 'n', lines: 'n', bytes: 'c', delimiter: 'd', fields: 'f', human: 'h', 'human-readable': 'h', mode: 'm', directory: 'd', reverse: 'r', unique: 'u', count: 'c', quiet: 'q', append: 'a', lock: 'l', unlock: 'u', shell: 'shell', 'create-home': 'm' };
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '--') { r.push(...a.slice(i + 1)); break; }
    if (x.startsWith('--')) {
      const [n, v] = x.slice(2).split(/=(.*)/s);
      const k = longsAvecValeur.includes(n) ? n : longs[n] ?? n;
      if (v !== undefined) o.set(k, v);
      else if (longsAvecValeur.includes(n) || (k.length === 1 && avecValeur.includes(k))) o.set(k, a[++i] ?? '');
      else o.set(k, '');
    } else if (x.length > 1 && x[0] === '-') {
      for (let j = 1; j < x.length; j++) {
        if (avecValeur.includes(x[j])) { o.set(x[j], x.slice(j + 1) || (a[++i] ?? '')); break; }
        o.set(x[j], '');
      }
    } else r.push(x);
  }
  return { o, r };
}
const ech = (c: string) => c.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const qx = (x: string, vide = false) => (x === '' ? (vide ? '' : "''") : /[\s*?[\]'"$&|;<>()`\\!#~]/.test(x) ? "'" + x.replace(/'/g, "'\\''") + "'" : x);
const lignes = (c: string) => { const l = c.split('\n'); if (l[l.length - 1] === '') l.pop(); return l; };
const octets = (c: string) => new TextEncoder().encode(c).length;
const rwx = (b: number) => (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-');
function mode(n: Noeud) {
  const s = [...rwx(n.m >> 6), ...rwx(n.m >> 3), ...rwx(n.m)];
  if (n.m & 0o4000) s[2] = s[2] === 'x' ? 's' : 'S';
  if (n.m & 0o2000) s[5] = s[5] === 'x' ? 's' : 'S';
  if (n.m & 0o1000) s[8] = s[8] === 'x' ? 't' : 'T';
  return (n.t === 'f' ? '-' : n.t) + s.join('');
}
const liens = (n: Noeud) => (n.t === 'd' ? 2 + [...n.e.values()].filter((x) => x.t === 'd').length : 1);
const inodes = new WeakMap<Noeud, number>(); let dernierInode = 131072;
const inode = (n: Noeud) => { if (!inodes.has(n)) inodes.set(n, ++dernierInode); return inodes.get(n)!; };
const blocs = (n: Noeud, t: number) => (n.t === 'l' || n.t === 'c' || n.t === 'b' ? 0 : Math.ceil(t / 4096) * 4);
function humain(n: number) {
  if (n < 1024) return String(n);
  let u = -1; do { n /= 1024; u++; } while (n >= 1024 && u < 3);
  return (n < 10 ? (Math.ceil(n * 10) / 10).toFixed(1).replace('.', ',') : String(Math.ceil(n))) + 'KMGT'[u];
}
/** Comme humain(), mais en puissances de 1000 (df -H). */
function humainSI(n: number) {
  if (n < 1000) return String(n);
  let u = -1; do { n /= 1000; u++; } while (n >= 1000 && u < 3);
  return (n < 10 ? (Math.ceil(n * 10) / 10).toFixed(1).replace('.', ',') : String(Math.ceil(n))) + 'kMGT'[u];
}
const taillH = (s: string) => parseFloat(s.replace(',', '.')) * ({ K: 1e3, M: 1e6, G: 1e9 }[s.trim().match(/[KMG]/)?.[0] ?? ''] ?? 1) || 0;
const quote = (n: string, tty: boolean) => (tty && /[\s*?[\]'"$&|;<>()`\\!]/.test(n) ? (n.includes("'") ? `"${n}"` : `'${n}'`) : n);
const echap = (t: string) => t.replace(/\\(n|t|r|a|b|\\|0[0-7]{0,3}|e)/g, (_, c) => ({ n: '\n', t: '\t', r: '\r', a: '', b: '', '\\': '\\', e: '' } as any)[c] ?? (c[0] === '0' ? String.fromCharCode(parseInt(c, 8) || 0) : c));
function classes(s: string) {
  const c: Record<string, string> = { digit: '0-9', alpha: 'A-Za-zÀ-ÿ', alnum: 'A-Za-zÀ-ÿ0-9', upper: 'A-Z', lower: 'a-z', space: '\\s', punct: '!-\\/:-@\\[-`{-~', blank: ' \\t' };
  return s.replace(/\[:(\w+):\]/g, (_, k) => c[k] ?? '').replace(/\[(?!:)/g, '\\[');
}
/** Expression POSIX (basique ou étendue) → JavaScript */
function bre(p: string, etendu: boolean) {
  let r = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '[') {
      let f = i + 1; if (p[f] === '^') f++; if (p[f] === ']') f++;
      while (f < p.length && p[f] !== ']') f += p.startsWith('[:', f) ? Math.max(2, p.indexOf(':]', f) + 2 - f) : 1;
      r += '[' + classes(p.slice(i + 1, f).replace(/\\/g, '\\\\')) + ']'; i = f; continue;
    }
    if (c === '\\') {
      const s = p[++i] ?? '';
      r += !etendu && '(){}|+?'.includes(s) ? s : s === '<' || s === '>' ? '\\b' : /[a-zA-Z0-9]/.test(s) && !'wWsSbB'.includes(s) && !/\d/.test(s) ? s : '\\' + s;
      continue;
    }
    r += !etendu && '(){}|+?'.includes(c) ? '\\' + c : c === '*' && (r === '' || r === '^') ? '\\*' : c;
  }
  return r;
}
