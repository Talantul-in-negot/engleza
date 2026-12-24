// Teste pentru engleza (Past Simple): date, verificarea răspunsurilor și progresul (XP, niveluri, insigne).
// Rulare: node --test tests/engleza.test.mjs   (cere ca depozitul `shared` să fie alături și `npm install` făcut în el)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { deschide, scrie } from '../../shared/tests/pagina.mjs';

const HTML = path.resolve(import.meta.dirname, '../index.html');
const GANCA = [["const IDX={};items.forEach(i=>IDX[KEY(i)]=i);",
  'window.__t={items,IDX,KEY,CATS,norm,get LV(){return LV},newPractice,newTest,get S(){return S},get P(){return P},get R(){return R},get sel(){return sel}};']];
const deschidePagina = stocare => {
  const p = deschide(HTML, { ganci: GANCA, stocare });
  after(() => p.w.close());
  return p;
};

/** Rezolvă un joc de întrebări: scrie răspunsul dat de `raspuns(q)`, apoi „Continuă”, până la ecranul final. */
function rezolva(p, raspuns, max = 500) {
  const t = p.w.__t;
  for (let n = 0; n < max && t.S && !t.S.done && t.S.i < t.S.q.length; n++) {
    const q = t.S.q[t.S.i];
    const inp = t.S.root.querySelector('#ans');
    scrie(p.w, inp, raspuns(q));
    const cnt = t.S.root.querySelector('#cnt');
    if (cnt && t.S.mode !== 'test') cnt.onclick();
  }
}
const ecran = p => p.w.__t.S.root.textContent;

test('datele: fiecare exercițiu are tip, enunț și cel puțin un răspuns', () => {
  const { w } = deschidePagina({});
  const { items, IDX, CATS } = w.__t;
  assert.ok(items.length > 300);
  for (const i of items) {
    assert.ok(CATS[i.c], 'tip necunoscut: ' + i.c);
    assert.ok(i.p && i.a.length && i.a.every(x => x && x.trim()), 'gol: ' + i.p);
    assert.doesNotMatch(i.p + i.a.join(), /undefined|null|\[object|NaN/);
  }
  // cheia din repetiția spațiată e unică pentru fiecare exercițiu (dictările au toate enunțul „(ascultă)”)
  assert.equal(Object.keys(IDX).length, items.length, 'chei duplicate');
  for (const i of items) assert.equal(IDX[w.__t.KEY(i)], i);
});

test('explicația: la was/were nu se dă regula cu didn\'t', () => {
  const { items } = deschidePagina({}).w.__t;
  assert.equal(items.filter(i => i.n === 'n' && !/didn't/.test(i.a.join())).map(i => i.p + ' → ' + i.a[0]).join('\n'), '');
  assert.equal(items.find(i => i.p === 'They were at the shops.').n, 'be');
});

test('verificarea răspunsului: majuscule, apostrof, forme scurte și punctuația finală', () => {
  const { norm } = deschidePagina({}).w.__t;
  assert.equal(norm("They DID NOT go."), norm("they didn't go"));
  assert.equal(norm("She didn’t go?"), norm("she didn't go"));
  assert.equal(norm("It was not  me!"), "it wasn't me");
  assert.equal(norm("I cannot"), "i can't");
  assert.notEqual(norm("he went"), norm("he go"));
});

test('exersare cu toate răspunsurile corecte: rundă terminată, XP și insigne', () => {
  const p = deschidePagina({});
  const t = p.w.__t;
  p.d.querySelector('#go').click();
  const total = t.S.q.length;
  assert.equal(total, 20);
  rezolva(p, q => q.a[0]);
  assert.match(ecran(p), /Rundă terminată/);
  assert.match(ecran(p), new RegExp(`${total} / ${total}`));
  assert.ok(t.R.xp >= total * 10, 'XP: ' + t.R.xp);
  assert.ok(t.R.insigne.first && t.R.insigne.s5, 'insigne: ' + Object.keys(t.R.insigne));
  assert.ok(t.P.xp === t.R.xp && t.P.badges.includes('first'), 'oglinda P');
  const salvat = JSON.parse(p.w.localStorage.getItem('xp_Elev'));
  assert.equal(salvat.xp, t.R.xp);
  assert.deepEqual(p.erori, []);
});

test('fiecare răspuns alternativ este acceptat', () => {
  const p = deschidePagina({});
  const t = p.w.__t;
  const cu = t.items.filter(i => i.a.length > 1);
  assert.ok(cu.length > 5);
  for (const i of cu.slice(0, 40)) for (const a of i.a) assert.ok(i.a.some(x => t.norm(x) === t.norm(a.toUpperCase())), i.p);
});

test('răspuns greșit: se arată cel corect, nu dă XP, întrebarea revine', () => {
  const p = deschidePagina({});
  const t = p.w.__t;
  p.d.querySelector('#go').click();
  const lung = t.S.q.length, q = t.S.q[0];
  scrie(p.w, t.S.root.querySelector('#ans'), 'zzz greșit');
  assert.equal(t.R.xp, 0);
  assert.match(t.S.root.querySelector('#fb').textContent, new RegExp(q.a[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.equal(t.S.q.length, lung + 1, 'întrebarea trebuie să revină');
  assert.equal(t.R.run, 0);
});

test('„Nu știu” arată răspunsul și nu dă punctaj', () => {
  const p = deschidePagina({});
  const t = p.w.__t;
  p.d.querySelector('#go').click();
  const q = t.S.q[0];
  t.S.root.querySelector('#skp').click();
  assert.equal(t.R.xp, 0);
  assert.ok(t.S.root.querySelector('#fb').textContent.includes(q.a[0]));
});

test('testul: răspunsuri corecte dau 100%, insigna Test peste 90% și cel mai bun scor', () => {
  const p = deschidePagina({});
  const t = p.w.__t;
  t.newTest();
  const total = t.S.q.length;
  assert.equal(total, 20);
  rezolva(p, q => q.a[0]);
  assert.match(ecran(p), /Rezultatul testului/);
  assert.match(ecran(p), new RegExp(`${total} / ${total}`));
  assert.ok(t.R.insigne.t90);
  assert.ok(t.R.xp >= total * 15, 'XP test: ' + t.R.xp);
  assert.deepEqual(p.erori, []);
});

test('testul: răspunsuri greșite dau scor mic și lista greșelilor, fără insigna Test', () => {
  const p = deschidePagina({});
  const t = p.w.__t;
  t.newTest();
  rezolva(p, () => 'nimic');
  assert.match(ecran(p), /0 \/ 20/);
  assert.match(ecran(p), /Ce ai greșit/);
  assert.ok(!t.R.insigne.t90);
});

test('progresul vechi (prof_) se copiază o dată în formatul comun, fără pierderi', () => {
  const p = deschidePagina({ players: ['Elev'], cur: 'Elev', prof_Elev: { xp: 640, ok: 80, badges: ['first', 's5'], last: '2026-1-5', ds: 4 } });
  const t = p.w.__t;
  assert.equal(t.R.xp, 640);
  assert.equal(t.R.ok, 80);
  assert.ok(t.R.insigne.first && t.R.insigne.s5);
  assert.equal(t.R.zile.max, 4, 'cea mai lungă serie se păstrează (seria curentă se actualizează la deschidere)');
  assert.equal(p.d.querySelector('#plv').textContent, 'Scriitor de propoziții'); // 640 XP: între 450 și 700
});

test('profiluri: progresul fiecărui elev e separat', () => {
  const p = deschidePagina({ players: ['Ana', 'Ben'], cur: 'Ana', xp_Ana: { xp: 120 }, xp_Ben: { xp: 500 } });
  const t = p.w.__t;
  assert.equal(t.R.xp, 120);
  assert.equal(p.d.querySelector('#plv').textContent, 'Explorator');
});

test('date stricate nu strică pagina', () => {
  const p = deschidePagina({ players: 'nu-este-lista', xp_Elev: '{rupt', prof_Elev: '???', st_Elev: 'x' });
  assert.ok(p.w.__t.R.xp >= 0);
  assert.deepEqual(p.erori, []);
});

test('dictări: greșeala la una se ține minte separat și revine la exersarea greșelilor', () => {
  const p = deschidePagina({});
  const t = p.w.__t;
  const dict = t.items.filter(i => i.c === 'dict');
  assert.ok(dict.length >= 5);
  p.d.querySelector('#go').click(); // pornește o rundă ca să existe starea aplicației
  const { S } = t;
  S.q.splice(0, S.q.length, dict[3]);
  S.i = 0;
  p.w.eval('drawQ()');
  S.root.querySelector('#skp').click(); // „Nu știu” la dictarea a patra
  const chei = Object.keys(JSON.parse(p.w.localStorage.getItem('st_Elev')));
  assert.deepEqual(chei, [t.KEY(dict[3])]);
  assert.equal(t.IDX[chei[0]], dict[3], 'cheia duce la propoziția greșită');
});

test('răspunsuri bune scrise altfel: was/were, fără virgulă, cu „you”', () => {
  const p = deschidePagina({});
  const t = p.w.__t;
  const incearca = (prefix, v) => {
    const q = t.items.find(i => i.p.startsWith(prefix));
    p.d.querySelector('#go').click();
    t.S.q.splice(0, t.S.q.length, q);
    p.w.eval('drawQ()');
    scrie(p.w, t.S.root.querySelector('#ans'), v);
    return t.S.res.at(-1).ok;
  };
  p.d.querySelector('#go').click();
  assert.ok(incearca('be → ?', 'was/were'));
  assert.ok(incearca('burn → ?', 'burned, burnt'));
  assert.ok(!incearca('be → ?', 'was/are'));
  assert.ok(incearca('Did you play tennis? (da)', 'yes I did'));
  assert.ok(incearca('I went to work', 'How did you go to work?'));
});

test('exersare: scorul numără prima încercare și arată greșelile', () => {
  const p = deschidePagina({});
  const t = p.w.__t;
  p.d.querySelector('#go').click();
  const vazute = new Set();
  rezolva(p, q => vazute.has(q) ? q.a[0] : (vazute.add(q), 'nimic'));
  assert.match(ecran(p), /0 \/ 20/);
  assert.match(ecran(p), /Ce ai greșit/);
  assert.ok(t.S.root.querySelector('#rm'));
  assert.equal(t.S.q.length, 40, 'fiecare întrebare greșită revine o singură dată');
});

test('statistici: testul se înregistrează', () => {
  const p = deschidePagina({});
  p.w.__t.newTest();
  rezolva(p, q => q.a[0]);
  assert.equal(JSON.parse(p.w.localStorage.getItem('stat:engleza')).n, 20);
});

test('cel mai bun scor la test e al fiecărui jucător', () => {
  const p = deschidePagina({ players: ['Ana', 'Ben'], cur: 'Ana', best: 95 });
  assert.match(p.d.querySelector('#testbox').textContent, /95%/);
  const sel = p.d.querySelector('#pls');
  sel.innerHTML = '<option selected>Ben</option>';
  sel.onchange({ target: { value: 'Ben' } });
  assert.doesNotMatch(p.d.querySelector('#testbox').textContent, /95%/);
});

test('fără motorul de recompense pagina tot merge', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const f = path.join(os.tmpdir(), 'engleza-fara-recompense.html');
  fs.writeFileSync(f, fs.readFileSync(HTML, 'utf8').replace(/<script src="[^"]*recompense[^"]*"><\/script>/, ''));
  const p = deschide(f, { ganci: GANCA, stocare: { xp_Elev: { xp: 300 } } });
  after(() => { p.w.close(); fs.rmSync(f, { force: true }); });
  assert.deepEqual(p.erori, []);
  p.d.querySelector('#go').click();
  rezolva(p, q => q.a[0]);
  assert.match(ecran(p), /20 \/ 20/);
  assert.equal(JSON.parse(p.w.localStorage.getItem('xp_Elev')).xp, 300);
});

test('date meșterite în stocare (fișier de progres străin): nimic nu ajunge HTML în pagină', async () => {
  const rau = '<img src=x onerror="window.SPART=1">';
  const p = deschidePagina({ players: ['Elev', 'Ana', 5], cur: 'Elev', best_Elev: rau, prof_Ana: { xp: rau, badges: { length: rau } }, friends: { Ion: { x: rau, b: rau, d: rau } },
    prof_Elev: { ds: rau, sec: rau, dstreak: rau, daily: { d: rau, done: true, sc: rau }, cs: { be: { n: rau, k: rau }, [rau]: { n: 1, k: 1 } } }, xp_Elev: { xp: rau, zile: { ultima: 5, serie: rau } }, st_Elev: { x: { w: rau } } });
  p.w.location.hash = '#profil'; await new Promise(r => setTimeout(r, 60));
  assert.equal(p.d.querySelectorAll('img').length, 0); assert.deepEqual(p.erori, []);
  assert.match(p.d.querySelector('#lb').textContent, /Ana/); // clasamentul chiar s-a desenat
});

test('progresul bun trece neschimbat prin verificare', () => {
  const st = { 'be|x': { b: 2, d: 5, w: 1, n: 3 } };
  const p = deschidePagina({ players: ['Elev'], cur: 'Elev', st_Elev: st, prof_Elev: { xp: 40, verbs: 7, game: 2, tbest: 9, sec: 61.5, dl: '2026-1-2', dstreak: 3, bossDone: 1, stories: 4, badges: ['first'], cs: { be: { n: 4, k: 3 } }, daily: { d: '2026-1-2', done: true, sc: 4 } }, xp_Elev: { xp: 40, ok: 4, insigne: { first: 'x' }, zile: { ultima: '2026-01-02', serie: 1, max: 6 } } });
  const { P, R } = p.w.__t, ia = k => JSON.parse(p.w.localStorage.getItem(k));
  assert.deepEqual([P.verbs, P.game, P.tbest, P.sec, P.dl, P.dstreak, P.bossDone, P.stories, P.cs.be.n, P.daily.sc], [7, 2, 9, 61.5, '2026-1-2', 3, 1, 4, 4, 4]);
  assert.equal(R.xp, 40); assert.equal(R.zile.max, 6); assert.ok(R.insigne.first); assert.deepEqual(ia('st_Elev'), st);
});

test('două file: punctele din cealaltă filă nu se pierd', () => {
  const p = deschidePagina({}), t = p.w.__t, ls = p.w.localStorage;
  t.newPractice(); const q = t.S.q[0]; scrie(p.w, t.S.root.querySelector('#ans'), q.a[0]); assert.ok(t.R.xp > 0);
  // cealaltă filă: +100 XP, un elev nou și o povestire
  const x = JSON.parse(ls.getItem('xp_Elev')), pr = JSON.parse(ls.getItem('prof_Elev')); x.xp += 100; pr.xp += 100; pr.stories = 1;
  ls.setItem('xp_Elev', JSON.stringify(x)); ls.setItem('prof_Elev', JSON.stringify(pr)); ls.setItem('players', '["Elev","Ana"]');
  t.S.root.querySelector('#cnt').click(); scrie(p.w, t.S.root.querySelector('#ans'), t.S.q[1].a[0]);
  const dupa = JSON.parse(ls.getItem('xp_Elev'));
  assert.ok(dupa.xp > x.xp, `${dupa.xp} > ${x.xp}`); assert.equal(dupa.ok, 2);
  assert.equal(JSON.parse(ls.getItem('prof_Elev')).stories, 1); assert.deepEqual(JSON.parse(ls.getItem('players')), ['Elev', 'Ana']);
});

test('partea subliniată [[…]]: fără paranteze în fereastra robotelului și în statistici', async () => {
  const p = deschidePagina({}), { w, d } = p, form = d.querySelector('[data-rb=form]');
  const ask = async t => { form.querySelector('input').value = t; form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 60)); };
  // rămân doar exercițiile cu parte subliniată, ca întrebarea să fie sigur una dintre ele
  const { items } = w.__t, wh = items.filter(i => i.c === 'wh' && i.p.includes('[[')); assert.ok(wh.length > 5);
  items.splice(0, items.length, ...wh);
  await ask('întreabă-mă tu');
  const panou = d.querySelector('#askpanel');
  assert.match(panou.textContent, /Întrebarea 1 din 5/); assert.ok(panou.querySelector('.q u'), 'partea subliniată'); assert.doesNotMatch(panou.textContent, /\[\[|\]\]/);
  scrie(w, panou.querySelector('input.txt'), 'xyz'); await new Promise(r => setTimeout(r, 60));
  assert.doesNotMatch(panou.textContent, /\[\[|\]\]|undefined/);
  const g = JSON.parse(w.localStorage.getItem('stat:engleza')).g[0];
  assert.match(g.q, /\*\*.+\*\*/); assert.doesNotMatch(g.q, /\[\[/); assert.match(g.k, /\[\[.*\]\].* \| /);
  assert.deepEqual(p.erori, []);
});
