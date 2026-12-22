# Verbale 01 – Impostazione del sito portfolio

## 1. Obiettivo

Realizzare un sito web da usare all'esame di Stato come portfolio personale: un unico posto dove presentare chi sono, il percorso scolastico, le esperienze di Formazione Scuola-Lavoro, i progetti informatici e le attività fuori dalla scuola. Il sito deve servire da traccia per l'esposizione orale e restare consultabile anche dopo, come biglietto da visita.

## 2. Richieste del docente

I punti indicati per l'esposizione orale:

1. **Breve descrizione personale**: chi sono, il percorso scolastico e formativo, gli interessi legati al percorso.
2. **Formazione Scuola-Lavoro**: descrizione dell'azienda ospitante e del suo core business, mansioni svolte, concetti di lezione applicati, impressioni personali, confronto con il tutor aziendale.
3. **Attività extrascolastiche promosse dalla scuola** (olimpiadi, hackathon): cosa si doveva fare, cosa si è appreso, impressioni positive o negative.
4. **Attività personali** utili all'esposizione orale.

### Dove si trovano nel sito

| Richiesta | Pagina |
|---|---|
| 1. Descrizione personale | **Chi sono**: percorso, competenze, modo di lavorare, lingue e certificazioni, futuro, curriculum |
| 2. FSL | **Esperienze → FSL a i-LABS**: azienda e attività, mansioni, progetti realizzati, lavoro in coppia, ruolo del tutor, cosa ho imparato |
| 3. Attività promosse dalla scuola | **Esperienze → Erasmus a Dublino** (svolto all'interno della FSL) |
| 4. Attività personali | **Attività** (scout, volontariato in piscina, calcio, Baskin) e **Progetti** personali |

## 3. Implementazione

### Struttura delle sezioni

Il sito è diviso per tipo di contenuto, non per anno scolastico, così ogni pagina corrisponde a una parte dell'esposizione:

- **Home**: presentazione breve, collegamenti alle sezioni e un carosello "In evidenza" che mostra progetti, attività ed esperienze in ordine casuale.
- **Chi sono**: la parte personale e le certificazioni (inglese B2, francese A2), con il curriculum in PDF.
- **Esperienze**: FSL a i-LABS Industry ed Erasmus a Dublino, raccontate per temi con foto e dati in sintesi (dove, quando, ruolo).
- **Progetti**: sei progetti in card filtrabili per contesto (Scuola, FSL, Personale) e per tecnologia. Ogni card apre una scheda di dettaglio.
- **Attività**: le attività extrascolastiche, ognuna con la sua scheda di dettaglio.

### Progetti presentati

| Progetto | Contesto | Tecnologie |
|---|---|---|
| Roomtone, app Android | Personale | Kotlin, Jetpack Compose |
| Gestionale personale, app web | FSL | TypeScript, Next.js, React, Supabase, PostgreSQL |
| SgrunfRunner, gioco per browser | FSL | JavaScript, HTML, CSS, Supabase |
| Sarnano Comix Quest, caccia al tesoro elettronica | FSL | C++, ESP32, ESP-NOW, PlatformIO |
| iLabs Ultron, bot Telegram | FSL | Python, python-telegram-bot, pandas |
| CheeseChase, videogioco per Windows | Scuola | C#, Windows Forms |

Ogni progetto ha il link al codice su GitHub e, dove possibile, una versione da provare.

### Stack usato

- **HTML, CSS e JavaScript senza framework**: il sito è semplice, non serve una build e si pubblica su qualsiasi hosting statico (ad esempio GitHub Pages).
- **CSS** con variabili per colori e misure, tema chiaro e scuro (segue il sistema o si sceglie dal pulsante), menu mobile con il `popover` nativo del browser.
- **Font e icone locali** (DM Sans, IBM Plex Mono, icone Lucide in un unico file SVG): il sito funziona anche senza connessione e non dipende da servizi esterni.
- **Foto in WebP**, con dimensioni dichiarate e caricamento differito per pagine leggere.
- **Accessibilità**: link "Vai al contenuto", testi alternativi sulle foto, carosello con pausa e rispetto della preferenza "riduci movimento".

### Uso del JSON

Progetti, attività e contenuti in evidenza stanno in un unico file, `data/catalogo.json`. Lo script `src/app.js` lo legge e costruisce card, filtri, carosello e schede di dettaglio. L'email invece è scritta in `src/app.js`, codificata (Base64, al contrario) e ricomposta solo dallo script: così non compare in chiaro né nell'HTML né nel JSON. Il numero di telefono non è pubblicato.

Motivi della scelta:

- **Un solo posto da modificare**: per aggiungere un progetto basta una voce nel JSON, e card, filtri e pagina di dettaglio si creano da soli.
- **Due modelli invece di dieci pagine**: `progetto.html?id=...` e `scheda-attivita.html?id=...` mostrano qualsiasi voce, senza duplicare HTML.
- **Contenuti separati dalla grafica**: il testo si aggiorna senza toccare il codice.

Il prezzo è che il sito va aperto da un server (`python3 -m http.server 8000`) e non con un doppio clic, perché il browser blocca la lettura del JSON da file locale.

### Struttura del repository su GitHub

Il codice sta nel repository `CLASSI-PALLOTTA/pcto-lorenzo-federici` ed è pubblicato con GitHub Pages: ogni push sul ramo `main` aggiorna il sito, senza passaggi di build. Il link al repository è anche nel footer di ogni pagina ("Codice del sito").

I file sono divisi per ruolo, così si capisce subito dove mettere le mani:

```
pcto-lorenzo-federici/
├── index.html               Home: presentazione, sezioni, carosello
├── chi-sono.html            descrizione personale e certificazioni
├── esperienze.html          FSL a i-LABS ed Erasmus a Dublino
├── progetti.html            elenco dei progetti con i filtri
├── attivita.html            elenco delle attività extrascolastiche
├── progetto.html            modello di dettaglio (?id=...) per i progetti
├── scheda-attivita.html     modello di dettaglio (?id=...) per le attività
├── css/
│   ├── variables.css        font, colori dei due temi, misure, spaziature
│   ├── layout.css           base, header, footer, griglie delle pagine
│   └── components.css       pulsanti, card, carosello, filtri, immagini
├── src/
│   └── app.js               legge il JSON e crea card, filtri, carosello, dettagli, tema
├── data/
│   └── catalogo.json        contenuti: progetti, attività, in evidenza
├── resources/
│   ├── img/                 foto (projects, activities, experiences), favicon, icone
│   ├── video/               video dell'Erasmus a Dublino, compresso per il web
│   ├── cv/                  curriculum in PDF
│   └── certificazioni/      certificati di inglese (B2) e francese (A2)
├── fonts/                   DM Sans e IBM Plex Mono, con licenza OFL
├── docs/
│   └── verbali-di-riunione/ verbali del progetto (questo file)
├── sitemap.xml              elenco delle pagine per i motori di ricerca
└── README.md                descrizione breve e rimando ai verbali
```

Criteri usati per la struttura:

- **Pagine nella radice**: gli indirizzi restano corti (`.../progetti.html`) e tutti i percorsi relativi partono dallo stesso punto.
- **Codice separato per tipo**: lo stile in `css/` (diviso in variabili, impaginazione e componenti), la logica in `src/`, i contenuti in `data/`. Per cambiare un testo si tocca solo il JSON, per cambiare un colore solo `variables.css`.
- **Materiale del sito in `resources/`**: immagini, video, curriculum e certificazioni sono raccolti in un'unica cartella, separati dal codice. Le foto sono divise in sottocartelle per sezione (progetti, attività, esperienze), così il nome del file basta a capire a cosa serve.
- **Documentazione in `docs/`**: contiene solo i verbali, cioè il materiale che descrive il progetto e non viene mostrato nel sito.

Header e footer sono scritti in ogni pagina, così la navigazione funziona anche se il JavaScript non parte.
