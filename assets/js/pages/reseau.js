(function () {
  var html = document.documentElement, main = document.getElementById('contenu');
  function visiteur() { return html.getAttribute('data-compte') === 'visiteur'; }
  /* Visiteur : les actions de membre passent par la connexion, puis reviennent ici */
  function garde() { if (visiteur()) { location.href = 'connexion.html?retour=reseau.html'; return true; } return false; }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); }
  function nb(el, d) { el.textContent = Math.max(0, +el.textContent + d); }
  function moi() { return window.PME && PME.type() ? PME.comptes[PME.type()] : null; }

  /* Onglets de section */
  var onglets = [].slice.call(document.querySelectorAll('.gr-onglets [role="tab"]'));
  function vue(v, focus) {
    if (visiteur() && (v === 'relations' || v === 'invitations')) v = 'actualites';
    main.setAttribute('data-vue', v);
    onglets.forEach(function (o) { var on = o.dataset.vue === v; o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1; if (on && focus) o.focus(); });
    document.querySelectorAll('.gr-panneau').forEach(function (p) { p.hidden = p.id !== 'gr-p-' + v; });
  }
  onglets.forEach(function (o) {
    o.addEventListener('click', function () { vue(o.dataset.vue); history.replaceState(null, '', '#' + o.dataset.vue); });
    o.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var vis = onglets.filter(function (x) { return x.offsetParent; }), i = vis.indexOf(o);
      vue(vis[(i + (e.key === 'ArrowRight' ? 1 : vis.length - 1)) % vis.length].dataset.vue, true);
    });
  });
  document.querySelectorAll('[data-aller]').forEach(function (b) {
    b.addEventListener('click', function () { vue(b.dataset.aller); document.querySelector('.gr-onglets').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  });
  var h = location.hash.slice(1);
  if (/^(actualites|relations|invitations|suggestions)$/.test(h)) vue(h);

  /* Fil : onglets, hashtag, secteurs */
  var etat = { fil: 'pour', tag: '', lib: '', secteurs: [] }, suivis = { tv: 1, ng: 1, sb: 1, vl: 1 };
  var fil = document.getElementById('gr-fil'), actif = document.getElementById('gr-actif'), q = document.getElementById('gr-tag-q');
  function filtrer() {
    var n = 0;
    fil.querySelectorAll('.gr-post').forEach(function (p) {
      var d = p.dataset, ok = etat.fil === 'abo' ? !!suivis[d.auteur] || d.auteur === 'moi' : etat.fil === 'pour' || d.type === etat.fil;
      if (ok && etat.tag) ok = d.tags.split(' ').map(norm).indexOf(etat.tag) > -1;
      if (ok && etat.secteurs.length) ok = etat.secteurs.indexOf(d.secteur) > -1 || d.auteur === 'moi';
      if (p.dataset.masque) ok = false; p.hidden = !ok; if (ok) n++;
    });
    document.getElementById('gr-vide').hidden = n > 0;
    document.getElementById('gr-vide-texte').textContent = etat.fil === 'abo' && !etat.tag ? 'Aucune entreprise suivie n\'a publié récemment. Appuyez sur « Suivre » sur une publication.' : 'Aucune publication ne correspond à ces filtres.';
    actif.hidden = !etat.tag;
    actif.innerHTML = etat.tag ? 'Fil filtré par <strong></strong> · <span class="mono">' + n + '</span> publication' + (n > 1 ? 's' : '') + ' <button class="gr-lien" type="button" data-retirer>Retirer</button>' : '';
    if (etat.tag) actif.querySelector('strong').textContent = '#' + etat.lib;
    document.querySelectorAll('[data-tag]').forEach(function (b) { b.setAttribute('aria-pressed', norm(b.dataset.tag) === etat.tag); });
  }
  function appliquer(t) { etat.lib = String(t).replace(/^#/, '').trim(); etat.tag = norm(etat.lib); q.value = etat.lib; filtrer(); }
  document.getElementById('gr-tag-form').addEventListener('submit', function (e) { e.preventDefault(); appliquer(q.value); });
  var filBtns = document.querySelectorAll('[data-fil]');
  filBtns.forEach(function (b) {
    b.addEventListener('click', function () { filBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); etat.fil = b.dataset.fil; filtrer(); });
  });
  document.querySelectorAll('button[data-secteur]').forEach(function (b) {
    b.addEventListener('click', function () {
      var s = b.dataset.secteur, i = etat.secteurs.indexOf(s);
      if (i < 0) etat.secteurs.push(s); else etat.secteurs.splice(i, 1);
      b.setAttribute('aria-pressed', i < 0);
      document.getElementById('gr-nb-sec').textContent = etat.secteurs.length ? '(' + etat.secteurs.length + ')' : '';
      filtrer();
    });
  });
  document.getElementById('gr-raz').addEventListener('click', function () {
    etat.tag = ''; q.value = ''; etat.secteurs = [];
    document.querySelectorAll('button[data-secteur]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    document.getElementById('gr-nb-sec').textContent = '';
    document.querySelector('[data-fil="pour"]').click();
  });

  /* Délégation : hashtags, suivre, réactions, partager, commentaires */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tag]'); if (t) { appliquer(t.dataset.tag); return; }
    if (e.target.closest('[data-retirer]')) { etat.tag = ''; q.value = ''; filtrer(); return; }
    var s = e.target.closest('[data-suivre]');
    if (s) {
      if (garde()) return;
      var id = s.dataset.suivre, on = !suivis[id];
      if (on) suivis[id] = 1; else delete suivis[id];
      document.querySelectorAll('[data-suivre="' + id + '"]').forEach(function (x) { x.setAttribute('aria-pressed', on); x.textContent = on ? 'Suivi' : 'Suivre'; });
      nb(document.getElementById('gr-nb-sui'), on ? 1 : -1);
      if (etat.fil === 'abo') filtrer();
      return;
    }
    if (e.target.closest('.gr-icone') && visiteur()) { e.preventDefault(); garde(); return; }
    var a = e.target.closest('[data-act]'); if (!a) return;
    var post = a.closest('.gr-post'), act = a.dataset.act;
    if (act === 'partager') {
      var o = fiche(post);
      PMESocial.partager({ titre: o.titre, url: o.url, fini: function () { nb(post.querySelector('[data-n="p"]'), 1); } });
      return;
    }
    if (act === 'commenter') { PMESocial.commentaires(suivi(post), true); return; }
    if (garde()) return;
    if (act === 'utile' || act === 'inutile') {
      var on2 = a.getAttribute('aria-pressed') !== 'true', autre = post.querySelector('[data-act="' + (act === 'utile' ? 'inutile' : 'utile') + '"]');
      a.setAttribute('aria-pressed', on2); nb(post.querySelector('[data-n="' + act[0] + '"]'), on2 ? 1 : -1);
      if (on2 && autre.getAttribute('aria-pressed') === 'true') { autre.setAttribute('aria-pressed', 'false'); nb(post.querySelector('[data-n="' + autre.dataset.act[0] + '"]'), -1); }
    }
  });
  document.querySelectorAll('.gr-sondage button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (garde()) return;
      b.parentNode.classList.add('gr-vote');
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); x.querySelector('.gr-pc').textContent = x.dataset.p + ' %'; x.querySelector('i').style.width = x.dataset.p + '%'; });
      /* Comme un repartage : publier sa réponse avec un texte et des # */
      var g = b.parentNode, post = g.closest('.gr-post'), r = post.querySelector('.gr-repondre');
      if (!r) { r = document.createElement('button'); r.type = 'button'; r.className = 'btn btn-contour gr-repondre'; r.textContent = 'Publier ma réponse'; g.after(r); }
      r.onclick = function () { PMESocial.repondre({ nom: post.querySelector('.gr-nom').textContent.trim(), question: post.querySelector('.gr-texte').textContent.trim(), reponse: b.querySelector('.gr-opt span').textContent.trim() }); };
    });
  });

  /* Commentaires : compteur, aperçu et fenêtre */
  function suivi(post) { return post.coms = post.coms || { id: post.id, maj: function (n) { var c = post.querySelector('[data-n="c"]'); c.textContent = n; c.nextSibling.textContent = ' commentaire' + (n > 1 ? 's' : '') + ' · '; } }; }
  function brancher(post) {
    if (post.coms || !post.querySelector('[data-act="commenter"]')) return;
    var o = suivi(post); o.maj(PMESocial.nbCom(post.id)); PMESocial.apercu(post.querySelector('.gr-actions'), o);
  }

  /* Ce qu'on partage ou enregistre */
  function fiche(post) {
    var t = post.querySelector('.gr-ao-titre, .gr-question, a.gr-article, .gr-texte'), im = post.querySelector('img.gr-visuel');
    return { id: 'reseau-' + post.id, titre: t ? t.textContent.trim().slice(0, 120) : 'Publication', sous: post.querySelector('.gr-nom').textContent, ini: post.querySelector('.gr-logo').textContent, img: im ? im.getAttribute('src') : '', url: 'reseau.html#' + post.id, tmp: post.dataset.auteur === 'moi' };
  }
  /* Publier */
  function publier(p) {
    var v = p.texte;
    var c = moi() || { ini: 'V', nom: 'Vous', role: '' }, tags = (v.match(/#[\wÀ-ÿ]+/g) || []).map(function (x) { return x.slice(1); });
    var art = document.createElement('article');
    art.className = 'gr-post'; art.id = 'pub-' + Date.now();
    art.dataset.type = p.opts ? 'sondage' : 'actu'; art.dataset.auteur = 'moi'; art.dataset.secteur = ''; art.dataset.tags = tags.join(' ');
    art.innerHTML = '<div class="gr-tranche"><span class="gr-genre"></span><time class="mono">à l\'instant</time></div><div class="gr-post-corps"><header class="gr-post-tete"><span class="gr-logo gr-logo-a" aria-hidden="true"></span><div><span class="gr-nom"></span><span class="gr-meta"></span></div><details class="gr-plus"><summary aria-label="Plus d\'options"><svg><use href="#i-points"/></svg></summary><div class="gr-plus-menu"><button type="button" data-act="enregistrer"><svg><use href="#i-signet"/></svg><span>Enregistrer</span></button><button type="button" data-act="masquer"><svg><use href="#i-croix"/></svg><span>Masquer cette publication</span></button><a href="signaler.html"><svg><use href="#i-drapeau"/></svg><span>Signaler</span></a></div></details></header>' + (v ? '<p class="gr-texte">' + PMESocial.texte(v, true) + '</p>' : '') + PMESocial.images(p, 'gr-visuel') + PMESocial.bloc(p) +
      '<p class="gr-stats"><span><span class="mono" data-n="u">0</span> utile · <span class="mono" data-n="i">0</span> inutile</span><span><span class="mono" data-n="c">0</span> commentaire · <span class="mono" data-n="p">0</span> partage</span></p><div class="gr-actions" role="group" aria-label="Réagir"><button type="button" data-act="commenter" aria-expanded="false"><svg aria-hidden="true"><use href="#i-bulle"/></svg><span>Commenter</span></button><button type="button" data-act="partager"><svg aria-hidden="true"><use href="#i-envoi"/></svg><span>Partager</span></button></div></div>';
    art.querySelector('.gr-genre').textContent = p.lib;
    art.querySelector('.gr-logo').textContent = c.ini; art.querySelector('.gr-nom').textContent = c.nom;
    art.querySelector('.gr-meta').textContent = (c.role ? c.role + ' · ' : '') + 'visible par : ' + p.portee.toLowerCase().replace('pme', 'PME');
    fil.prepend(art); vue('actualites'); document.getElementById('gr-raz').click();
    return art;
  }
  PMESocial.installer({ types: [['Actualité', 'Actualité'], ['Offre', 'Offre'], ['Question', 'Question']], publie: publier });

  /* Invitations : rail et onglet synchronisés */
  var traitees = {};
  document.querySelectorAll('[data-rep]').forEach(function (b) {
    b.addEventListener('click', function () {
      var cle = b.closest('[data-inv]').dataset.inv;
      if (traitees[cle]) return; traitees[cle] = 1;
      document.querySelectorAll('[data-inv="' + cle + '"]').forEach(function (li) {
        li.classList.add('gr-sort');
        var d = li.querySelector('.gr-duo'); if (d) d.outerHTML = '<p class="gr-meta gr-fait" role="status">Invitation ' + b.dataset.rep + '</p>';
      });
      document.querySelectorAll('[data-nb-inv]').forEach(function (n) { nb(n, -1); });
      if (b.dataset.rep === 'acceptée') nb(document.getElementById('gr-nb-rel'), 1);
    });
  });

  /* Se connecter (synchronisé par entreprise), annuler, filtres Cherche / Propose */
  var bascules = document.querySelectorAll('.gr-bascule');
  bascules.forEach(function (b) {
    b.dataset.off = b.textContent;
    b.addEventListener('click', function () {
      if (garde()) return;
      var on = b.getAttribute('aria-pressed') !== 'true';
      document.querySelectorAll('.gr-bascule[data-cle="' + b.dataset.cle + '"]').forEach(function (x) { x.setAttribute('aria-pressed', on); x.textContent = on ? x.dataset.on : x.dataset.off; });
    });
  });
  document.querySelectorAll('[data-annule]').forEach(function (b) {
    b.addEventListener('click', function () { b.outerHTML = '<span class="gr-meta">Annulée</span>'; });
  });
  document.querySelectorAll('.gr-filtre').forEach(function (g) {
    var puces = g.querySelectorAll('.puce');
    puces.forEach(function (b) {
      b.addEventListener('click', function () {
        puces.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        document.querySelectorAll(g.dataset.cible).forEach(function (s) { s.hidden = b.dataset.i !== 'tout' && s.dataset.i !== b.dataset.i; });
      });
    });
  });


  /* Double-clic sur une photo = Utile, comme sur les réseaux */
  fil.addEventListener('dblclick', function (e) {
    var img = e.target.closest('.gr-visuel'); if (!img) return;
    var post = img.closest('.gr-post'), b = post.querySelector('[data-act="utile"]'); if (!b) return;
    if (b.getAttribute('aria-pressed') !== 'true') b.click();
    if (visiteur()) return;
    var bulle = document.createElement('span'); bulle.className = 'gr-eclat'; bulle.innerHTML = '<svg><use href="#i-pouce"/></svg>';
    var r = img.getBoundingClientRect(), pr = img.parentNode.getBoundingClientRect();
    bulle.style.left = (e.clientX - pr.left) + 'px'; bulle.style.top = (e.clientY - pr.top) + 'px';
    img.parentNode.appendChild(bulle); setTimeout(function () { bulle.remove(); }, 900);
  });

  /* Enregistrer : dans la rangée Utile · Inutile · Commenter · Partager */
  function ajouterGarder(racine) {
    (racine || document).querySelectorAll('.gr-actions').forEach(function (r) {
      if (r.closest('.gr-post')) brancher(r.closest('.gr-post'));
      if (r.querySelector('[data-act="garder"]')) return;
      var g = document.createElement('button'); g.type = 'button'; g.dataset.act = 'garder'; g.setAttribute('aria-pressed', 'false');
      g.innerHTML = '<svg aria-hidden="true"><use href="#i-signet"/></svg><span>Enregistrer</span>';
      r.appendChild(g);
      var post = r.closest('.gr-post');
      if (post) PMESocial.peindre(g, PMESocial.garde('reseau-' + post.id));
      if (post) post.querySelectorAll('.gr-plus [data-act="enregistrer"]').forEach(function (x) { x.remove(); });
    });
  }
  ajouterGarder();
  new MutationObserver(function () { ajouterGarder(); }).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  document.addEventListener('click', function (e) {
    var g = e.target.closest('.gr-actions [data-act="garder"]'), p = g && g.closest('.gr-post');
    if (p && !visiteur()) PMESocial.enregistrer(g, fiche(p));
  });
  document.addEventListener('pme-gardes', function () {
    document.querySelectorAll('.gr-actions [data-act="garder"]').forEach(function (g) { PMESocial.peindre(g, PMESocial.garde('reseau-' + g.closest('.gr-post').id)); });
  });

  /* Menu ⋯ : enregistrer, masquer (avec annulation) */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.gr-plus [data-act]');
    document.querySelectorAll('.gr-plus[open]').forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
    if (!b) return;
    var post = b.closest('.gr-post'), menu = b.closest('.gr-plus');
    if (b.dataset.act === 'enregistrer') {
      if (garde()) return;
      var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on);
      b.querySelector('span').textContent = on ? 'Enregistré · retirer' : 'Enregistrer'; menu.open = false;
    }
    if (b.dataset.act === 'masquer') {
      menu.open = false;
      var note = document.createElement('div'); note.className = 'gr-masque';
      note.innerHTML = '<p>Publication masquée. Vous en verrez moins de ce type.</p><button type="button" class="gr-lien">Annuler</button>';
      post.hidden = true; post.dataset.masque = 1; post.before(note);
      note.querySelector('button').addEventListener('click', function () { delete post.dataset.masque; post.hidden = false; note.remove(); });
    }
  });

  /* Pastille « nouvelles publications » */
  var nv = document.getElementById('gr-nouveau');
  setTimeout(function () { nv.hidden = false; }, 6000);
  nv.addEventListener('click', function () {
    nv.hidden = true;
    var d = [
      { a: 'ng', ini: 'NG', c: 'g', n: 'Numérique Garonne', m: 'Services informatiques · Toulouse', t: 'Merci aux 40 entreprises venues à notre atelier sur la facture électronique. Le support est disponible dans le Guide PME.', tags: 'facturationelectronique' },
      { a: 'du', ini: 'DU', c: 'a', n: 'Métallerie Duclos', m: 'Métallerie · Vénissieux', t: 'Nous cherchons un partenaire en thermolaquage autour de Lyon pour des séries de 50 à 200 pièces.', tags: 'soustraitance' }
    ];
    d.reverse().forEach(function (x) {
      var art = document.createElement('article'); art.className = 'gr-post gr-arrive'; art.id = 'pub-n' + x.a;
      art.dataset.type = 'actu'; art.dataset.auteur = x.a; art.dataset.secteur = ''; art.dataset.tags = x.tags;
      art.innerHTML = '<div class="gr-tranche"><span class="gr-genre">Actualité</span><time class="mono">à l\'instant</time></div><div class="gr-post-corps"><header class="gr-post-tete"><span class="gr-logo' + (x.c ? ' gr-logo-' + x.c : '') + '" aria-hidden="true">' + x.ini + '</span><div><a class="gr-nom" href="entreprise.html">' + x.n + '</a> <svg class="sceau" aria-label="vérifiée"><use href="#i-sceau"/></svg><span class="gr-meta">' + x.m + '</span></div></header><p class="gr-texte">' + x.t + '</p><p class="gr-tags"><button type="button" data-tag="' + x.tags + '">#' + x.tags + '</button></p>' +
        '<p class="gr-stats"><span><span class="mono" data-n="u">0</span> utile · <span class="mono" data-n="i">0</span> inutile</span><span><span class="mono" data-n="c">0</span> commentaire · <span class="mono" data-n="p">0</span> partage</span></p><div class="gr-actions" role="group" aria-label="Réagir"><button type="button" data-act="utile" aria-pressed="false"><svg aria-hidden="true"><use href="#i-pouce"/></svg><span>Utile</span></button><button type="button" data-act="inutile" aria-pressed="false"><svg aria-hidden="true"><use href="#i-pouce-bas"/></svg><span>Inutile</span></button><button type="button" data-act="commenter" aria-expanded="false"><svg aria-hidden="true"><use href="#i-bulle"/></svg><span>Commenter</span></button><button type="button" data-act="partager"><svg aria-hidden="true"><use href="#i-envoi"/></svg><span>Partager</span></button></div></div>';
      fil.prepend(art);
    });
    filtrer();
    document.querySelector('.gr-fil-outils').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* Textes longs : « … voir plus » */
  fil.querySelectorAll('.gr-texte').forEach(function (t) {
    if (t.textContent.length < 220) return;
    t.classList.add('gr-court');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'gr-lien gr-voir'; b.textContent = '… voir plus';
    b.addEventListener('click', function () { t.classList.remove('gr-court'); b.remove(); });
    t.after(b);
  });

  /* Recherche dans mes relations */
  var rq = document.getElementById('gr-q');
  rq.addEventListener('input', function () {
    var v = norm(rq.value), n = 0;
    document.querySelectorAll('#gr-rel li').forEach(function (li) { var ok = norm(li.textContent).indexOf(v) > -1; li.hidden = !ok; if (ok) n++; });
    document.getElementById('gr-rel-vide').hidden = n > 0;
  });
})();
