"use strict";

const PERCORSO_CATALOGO = "data/catalogo.json";
const INTERVALLO_CAROSELLO = 30000; // millisecondi

/* ---------- Funzioni di supporto ---------- */

/** Crea un elemento HTML. I testi passano da textContent/append, mai da innerHTML. */
function crea(tag, attributi = {}, ...figli) {
  const elemento = document.createElement(tag);
  for (const [nome, valore] of Object.entries(attributi)) {
    if (valore != null) elemento.setAttribute(nome, valore); // salta gli attributi mancanti nel JSON
  }
  elemento.append(...figli.filter(Boolean));
  return elemento;
}

function creaIcona(nome) {
  const spazioSvg = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(spazioSvg, "svg");
  const uso = document.createElementNS(spazioSvg, "use");
  svg.setAttribute("class", "icona");
  svg.setAttribute("aria-hidden", "true");
  uso.setAttribute("href", `resources/img/icons.svg#${nome}`);
  svg.append(uso);
  return svg;
}

/** Restituisce la foto se "src" è compilato nel JSON, altrimenti il segnaposto. */
function creaMedia({ src, alt, etichetta, larghezza, altezza }) {
  // width/height dal JSON: il browser riserva lo spazio prima che la foto arrivi.
  if (src) return crea("img", { class: "media", src, alt, width: larghezza, height: altezza, loading: "lazy" });
  return crea("div", { class: "media segnaposto" }, creaIcona("image"), etichetta);
}

function creaTag(nomi, etichetta) {
  const voci = nomi.map((nome) => crea("li", {}, nome));
  return crea("ul", { class: "tag", "aria-label": etichetta }, ...voci);
}

function creaLinkEsterno(testo, url, classe) {
  return crea("a", { class: classe, href: url, target: "_blank", rel: "noopener" }, testo, creaIcona("external-link"));
}

function creaApprofondimenti(approfondimenti, livelloTitolo) {
  return approfondimenti.flatMap(({ titolo, testo }) => [
    crea(livelloTitolo, {}, titolo),
    crea("p", {}, testo),
  ]);
}

async function caricaCatalogo() {
  const risposta = await fetch(PERCORSO_CATALOGO);
  if (!risposta.ok) throw new Error(`Catalogo non disponibile (${risposta.status})`);
  return risposta.json();
}

/* ---------- Tema chiaro / scuro ---------- */

function iniziaTema() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const sistemaScuro = matchMedia("(prefers-color-scheme: dark)");

  document.querySelector("#tema").addEventListener("click", () => {
    const sistema = sistemaScuro.matches ? "dark" : "light";
    const attuale = meta.content === "light dark" ? sistema : meta.content;
    const nuovo = attuale === "dark" ? "light" : "dark";
    // Se il nuovo tema coincide con quello di sistema, si torna a seguire il sistema.
    meta.content = nuovo === sistema ? "light dark" : nuovo;
    try {
      if (nuovo === sistema) localStorage.removeItem("tema");
      else localStorage.setItem("tema", nuovo);
    } catch {
      // Memoria del browser bloccata: il tema vale solo per questa pagina.
    }
  });

  window.addEventListener("storage", (evento) => {
    if (evento.key === "tema") meta.content = evento.newValue ?? "light dark";
  });
}

/* ---------- Pannello contatti ---------- */

function iniziaContatti() {
  const contenitore = document.querySelector(".contatti");
  const pulsante = contenitore.querySelector("button");
  let bloccato = false; // true se aperto con un clic: non si chiude quando il mouse esce

  const imposta = (aperto) => {
    pulsante.setAttribute("aria-expanded", aperto);
    if (!aperto) bloccato = false;
  };

  contenitore.addEventListener("pointerenter", (evento) => {
    if (evento.pointerType === "mouse") imposta(true);
  });
  contenitore.addEventListener("pointerleave", (evento) => {
    if (evento.pointerType === "mouse" && !bloccato) imposta(false);
  });
  pulsante.addEventListener("click", () => {
    bloccato = !bloccato;
    imposta(bloccato);
  });
  contenitore.addEventListener("focusout", (evento) => {
    if (evento.relatedTarget && !contenitore.contains(evento.relatedTarget)) imposta(false);
  });
  document.addEventListener("pointerdown", (evento) => {
    if (!contenitore.contains(evento.target)) imposta(false);
  });
  document.addEventListener("keydown", (evento) => {
    if (evento.key !== "Escape" || pulsante.getAttribute("aria-expanded") !== "true") return;
    if (contenitore.contains(document.activeElement)) pulsante.focus();
    imposta(false);
  });
}

/**
 * Telefono ed email non compaiono in chiaro né nell'HTML né nel JSON:
 * sono salvati in Base64 e al contrario, e vengono ricomposti solo qui.
 * ponytail: offuscamento contro i bot che raccolgono indirizzi, non crittografia.
 */
const CONTATTI_CODIFICATI = {
  telefono: "OTcwNyA1NTggMTUzIDkzKw==",
  email: "bW9jLmxpYW1nQHRpLm96bmVyb2xpY2lyZWRlZg==",
};

const decodifica = (testo) => [...atob(testo)].reverse().join("");

function compilaContatti() {
  const telefono = decodifica(CONTATTI_CODIFICATI.telefono);
  const email = decodifica(CONTATTI_CODIFICATI.email);
  const linkTelefono = document.querySelector("#contatto-telefono");
  const linkEmail = document.querySelector("#contatto-email");
  linkTelefono.href = `tel:${telefono.replaceAll(" ", "")}`;
  linkTelefono.querySelector("span").textContent = telefono;
  linkEmail.href = `mailto:${email}`;
  linkEmail.querySelector("span").textContent = email;
}

/* ---------- Home: carosello ---------- */

function creaDiapositiva({ titolo, testo, collegamento, immagine }, indice, totale) {
  return crea(
    "div",
    { class: "diapositiva", role: "group", "aria-roledescription": "diapositiva", "aria-label": `${indice + 1} di ${totale}` },
    creaMedia(immagine),
    crea("div", { class: "testo" },
      crea("h3", {}, titolo),
      crea("p", {}, testo),
      crea("a", { class: "pulsante estesa", href: collegamento.url, "aria-label": `Approfondisci ${titolo}` }, "Approfondisci")),
  );
}

/** Esperienze (da "evidenza"), progetti e attività, in ordine casuale a ogni visita. */
function contenutiCarosello({ evidenza, progetti, attivita }) {
  const daVoce = (pagina) => ({ id, titolo, descrizione, immagine }) => ({
    titolo,
    testo: descrizione,
    collegamento: { url: `${pagina}?id=${id}` },
    immagine,
  });
  const contenuti = [
    ...evidenza,
    ...progetti.map(daVoce("progetto.html")),
    ...attivita.map(daVoce("scheda-attivita.html")),
  ];
  // Mescolamento di Fisher-Yates.
  for (let i = contenuti.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [contenuti[i], contenuti[j]] = [contenuti[j], contenuti[i]];
  }
  return contenuti;
}

function iniziaCarosello(carosello, contenuti) {
  const pista = carosello.querySelector(".carosello-pista");
  const punti = carosello.querySelector(".carosello-punti");
  const stato = carosello.querySelector("[role=status]");
  const pausa = carosello.querySelector("#carosello-pausa");
  const mouse = matchMedia("(hover: hover)");
  const diapositive = contenuti.map((voce, i) => creaDiapositiva(voce, i, contenuti.length));
  let corrente = 0;
  let inViaggio = false; // true mentre si scorre verso una diapositiva scelta con vaiA
  let annuncia = false; // i cambi automatici non vengono letti dagli screen reader
  let attivo = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timer;
  let attesa;

  const pulsanti = contenuti.map(({ titolo }, i) => {
    const punto = crea("button", { type: "button", "aria-label": `Mostra ${titolo}` });
    punto.addEventListener("click", () => vaiA(i));
    return punto;
  });

  const segnaCorrente = (indice) => {
    corrente = indice;
    pulsanti.forEach((punto, i) => punto.setAttribute("aria-current", i === corrente));
  };

  // Le diapositive fuori vista non devono ricevere il focus da tastiera.
  const aggiornaInert = () => diapositive.forEach((diapositiva, i) => { diapositiva.inert = i !== corrente; });

  const programma = () => {
    clearTimeout(timer);
    if (attivo) timer = setTimeout(avanzaDaSolo, INTERVALLO_CAROSELLO);
  };

  function vaiA(indice, automatico = false) {
    const destinazione = (indice + diapositive.length) % diapositive.length;
    // Tra l'ultima e la prima si salta, senza riavvolgere tutto il carosello.
    const salto = destinazione !== indice;
    annuncia = !automatico;
    inViaggio = true;
    segnaCorrente(destinazione); // subito, senza aspettare la fine dello scorrimento
    pista.scrollTo({
      left: diapositive[destinazione].offsetLeft - diapositive[0].offsetLeft,
      behavior: salto ? "instant" : "auto",
    });
    fineScorrimento();
    programma();
  }

  function avanzaDaSolo() {
    // Non si cambia diapositiva mentre qualcuno la sta leggendo o usando.
    const inUso = document.hidden || (mouse.matches && carosello.matches(":hover")) || carosello.querySelector(":focus-visible");
    if (inUso) programma();
    else vaiA(corrente + 1, true);
  }

  const piuVicina = () => {
    const passo = diapositive[1].offsetLeft - diapositive[0].offsetLeft;
    return Math.round(pista.scrollLeft / passo);
  };

  // Richiamata a ogni evento di scroll: agisce solo quando lo scorrimento si ferma.
  function fineScorrimento() {
    clearTimeout(attesa);
    attesa = setTimeout(() => {
      inViaggio = false;
      segnaCorrente(piuVicina());
      aggiornaInert();
      if (annuncia) stato.textContent = `${corrente + 1} di ${contenuti.length}: ${contenuti[corrente].titolo}`;
      annuncia = false;
    }, 150);
  }

  pista.addEventListener("scroll", () => {
    // Trascinamento a mano: i puntini seguono il dito.
    if (!inViaggio && piuVicina() !== corrente) {
      segnaCorrente(piuVicina());
      annuncia = true;
      programma();
    }
    fineScorrimento();
  }, { passive: true });

  const mostraPausa = () => {
    pausa.replaceChildren(creaIcona(attivo ? "pause" : "play"),
      crea("span", { class: "solo-lettori" }, attivo ? "Ferma lo scorrimento automatico" : "Avvia lo scorrimento automatico"));
  };
  pausa.addEventListener("click", () => {
    attivo = !attivo;
    mostraPausa();
    programma();
  });

  carosello.querySelector("[data-direzione=indietro]").addEventListener("click", () => vaiA(corrente - 1));
  carosello.querySelector("[data-direzione=avanti]").addEventListener("click", () => vaiA(corrente + 1));

  pista.append(...diapositive);
  punti.append(...pulsanti);
  segnaCorrente(0);
  aggiornaInert();
  mostraPausa();
  programma();
}

/* ---------- Progetti: card e filtri ---------- */

function creaCardProgetto(progetto) {
  const { id, titolo, descrizione, contesto, anno, tecnologie, repo, immagine } = progetto;
  return crea("article", { class: "card" },
    creaMedia(immagine),
    crea("div", { class: "card-testo" },
      crea("h2", {}, titolo),
      crea("p", { class: "dettaglio" }, `${contesto}, ${anno}`),
      crea("p", {}, descrizione),
      creaTag(tecnologie, "Tecnologie"),
      crea("div", { class: "azioni" },
        crea("a", { class: "pulsante estesa", href: `progetto.html?id=${id}`, "aria-label": `Approfondisci ${titolo}` }, "Approfondisci"),
        creaLinkEsterno("GitHub", repo, "pulsante secondario"))));
}

function valoriUnici(valori) {
  return [...new Set(valori)].sort((a, b) => a.localeCompare(b, "it"));
}

function iniziaProgetti(griglia, progetti) {
  const modulo = document.querySelector("#filtri");
  const stato = document.querySelector("#stato-progetti");

  for (const contesto of valoriUnici(progetti.map((p) => p.contesto))) {
    modulo.querySelector(".scelte").append(
      crea("label", {}, crea("input", { class: "solo-lettori", type: "radio", name: "contesto", value: contesto }), contesto));
  }
  for (const tecnologia of valoriUnici(progetti.flatMap((p) => p.tecnologie))) {
    modulo.elements.tecnologia.append(crea("option", { value: tecnologia }, tecnologia));
  }

  const aggiorna = () => {
    const { contesto, tecnologia } = Object.fromEntries(new FormData(modulo));
    const visibili = progetti.filter((p) =>
      (!contesto || p.contesto === contesto) && (!tecnologia || p.tecnologie.includes(tecnologia)));
    griglia.replaceChildren(...visibili.map(creaCardProgetto));
    if (visibili.length === 0) stato.textContent = "Nessun progetto con questi filtri. Prova a cambiarne uno.";
    else stato.textContent = visibili.length === 1 ? "1 progetto" : `${visibili.length} progetti`;
  };

  modulo.hidden = false;
  iniziaBarraFiltri(modulo);
  modulo.addEventListener("change", aggiorna);
  modulo.addEventListener("submit", (evento) => evento.preventDefault());
  aggiorna();
}

/**
 * Superata la barra dei filtri, basta risalire anche di poco perché ricompaia
 * fissata sotto l'header; scendendo si nasconde di nuovo.
 */
function iniziaBarraFiltri(modulo) {
  const posto = modulo.parentElement; // tiene lo spazio della barra quando diventa fissa
  const header = document.querySelector(".header");
  let ultimaY = scrollY;

  const aggiorna = () => {
    const y = scrollY;
    const fineHeader = header.getBoundingClientRect().bottom;
    const superata = posto.getBoundingClientRect().bottom < fineHeader;

    if (!modulo.classList.contains("fissa") && superata) {
      posto.style.height = `${posto.offsetHeight}px`; // niente salti nel contenuto
      modulo.classList.add("fissa");
    } else if (modulo.classList.contains("fissa") && !superata) {
      modulo.classList.remove("fissa", "visibile");
      posto.style.height = "";
    }
    if (modulo.classList.contains("fissa") && Math.abs(y - ultimaY) > 2) {
      // Su = mostra, giù = nascondi. Chi sta usando la barra non se la vede sparire.
      const inUso = modulo.contains(document.activeElement) && document.activeElement.tagName === "SELECT";
      modulo.classList.toggle("visibile", y < ultimaY || inUso);
    }
    ultimaY = y;
  };

  addEventListener("scroll", aggiorna, { passive: true });
  addEventListener("resize", () => {
    // Il layout cambia: si rimisura da zero.
    modulo.classList.remove("fissa", "visibile");
    posto.style.height = "";
    aggiorna();
  });
}

/* ---------- Attività: card ---------- */

function creaCardAttivita({ id, titolo, periodo, luogo, descrizione, valori, immagine }) {
  return crea("article", { class: "card" },
    creaMedia(immagine),
    crea("div", { class: "card-testo" },
      crea("h2", {}, titolo),
      crea("p", { class: "dettaglio" }, [luogo, periodo].filter(Boolean).join(". ")),
      crea("p", {}, descrizione),
      creaTag(valori, "Valori"),
      crea("div", { class: "azioni" },
        crea("a", { class: "pulsante estesa", href: `scheda-attivita.html?id=${id}`, "aria-label": `Approfondisci ${titolo}` }, "Approfondisci"))));
}

/* ---------- Pagina di dettaglio, comune a progetti e attività ---------- */

/** Cerca la voce indicata da "?id=" nell'indirizzo; se manca mostra un avviso. */
function trovaVoce(contenitore, voci, titoloErrore) {
  const id = new URLSearchParams(location.search).get("id");
  const voce = voci.find((v) => v.id === id);
  if (!voce) {
    contenitore.replaceChildren(
      crea("div", { class: "testata" },
        crea("h1", {}, titoloErrore),
        crea("p", {}, "Il collegamento non corrisponde a nessuna scheda. Torna all'elenco per sceglierne una.")));
  }
  return voce;
}

/** "dati" è un elenco di coppie [nome, valore]: quelle senza valore non compaiono. */
function mostraDettaglio(contenitore, voce, { azioni, titoloElenco, elenco, etichettaScheda, dati }) {
  document.title = `${voce.titolo} – Lorenzo Federici`;

  const righe = dati
    .filter(([, valore]) => valore)
    .map(([nome, valore]) => crea("div", {}, crea("dt", {}, nome), crea("dd", {}, valore)));

  contenitore.replaceChildren(
    crea("div", { class: "testata" },
      crea("h1", {}, voce.titolo),
      crea("p", {}, voce.introduzione),
      azioni && crea("div", { class: "azioni" }, ...azioni)),
    crea("div", { class: "progetto-corpo" },
      crea("div", { class: "testo" },
        creaMedia(voce.immagine),
        crea("h2", {}, titoloElenco),
        crea("ul", { class: "elenco" }, ...elenco.map((punto) => crea("li", {}, punto))),
        // La galleria è facoltativa nel JSON.
        ...(voce.galleria ?? []).map((foto) => {
          const img = creaMedia(foto);
          img.classList.add("originale"); // galleria: proporzioni vere, niente ritaglio
          return img;
        }),
        ...creaApprofondimenti(voce.approfondimenti, "h3")),
      crea("aside", { "aria-label": etichettaScheda },
        crea("div", { class: "progetto-scheda" }, crea("dl", { class: "dati" }, ...righe)))));
}

function iniziaProgetto(contenitore, progetti) {
  const progetto = trovaVoce(contenitore, progetti, "Progetto non trovato");
  if (!progetto) return;
  const { repo, link, funzioni, contesto, anno, autori, tecnologie } = progetto;
  mostraDettaglio(contenitore, progetto, {
    azioni: [
      creaLinkEsterno("Codice su GitHub", repo, "pulsante"),
      link && creaLinkEsterno(link.testo, link.url, "pulsante secondario"),
    ],
    titoloElenco: "Cosa fa",
    elenco: funzioni,
    etichettaScheda: "Scheda del progetto",
    dati: [["Contesto", contesto], ["Anno", anno], ["Realizzato da", autori], ["Tecnologie", creaTag(tecnologie, "Tecnologie")]],
  });
}

function iniziaSchedaAttivita(contenitore, elencoAttivita) {
  const attivita = trovaVoce(contenitore, elencoAttivita, "Attività non trovata");
  if (!attivita) return;
  const { punti, ruolo, luogo, periodo, valori, link } = attivita;
  mostraDettaglio(contenitore, attivita, {
    // I link sono facoltativi nel JSON: il primo è quello in evidenza.
    azioni: link?.map(({ testo, url }, i) => creaLinkEsterno(testo, url, i === 0 ? "pulsante" : "pulsante secondario")),
    titoloElenco: "In breve",
    elenco: punti,
    etichettaScheda: "Scheda dell'attività",
    dati: [["Ruolo", ruolo], ["Dove", luogo], ["Periodo", periodo], ["Valori", creaTag(valori, "Valori")]],
  });
}

/* ---------- Avvio ---------- */

async function avvia() {
  iniziaTema();
  iniziaContatti();
  compilaContatti(); // non dipende dal catalogo: funziona anche se il JSON non si carica

  const aree = {
    evidenza: document.querySelector("#carosello"),
    progetti: document.querySelector("#griglia-progetti"),
    progetto: document.querySelector("#progetto"),
    attivita: document.querySelector("#griglia-attivita"),
    schedaAttivita: document.querySelector("#attivita"),
  };

  try {
    const catalogo = await caricaCatalogo();
    if (aree.evidenza) iniziaCarosello(aree.evidenza, contenutiCarosello(catalogo));
    if (aree.progetti) iniziaProgetti(aree.progetti, catalogo.progetti);
    if (aree.progetto) iniziaProgetto(aree.progetto, catalogo.progetti);
    if (aree.attivita) aree.attivita.append(...catalogo.attivita.map(creaCardAttivita));
    if (aree.schedaAttivita) iniziaSchedaAttivita(aree.schedaAttivita, catalogo.attivita);
  } catch (errore) {
    console.error(errore);
    const area = Object.values(aree).find(Boolean);
    area?.replaceChildren(crea("p", { role: "alert" },
      "Non riesco a caricare i contenuti. Se hai aperto il file con un doppio clic, avvia il sito da un server locale come spiegato nel README."));
  }
}

avvia();
