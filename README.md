# Sito di Lorenzo Federici

Portfolio per l'esame di Stato: progetti, esperienze e attività.

**Link:** <https://classi-pallotta.github.io/pcto-lorenzo-federici/>

## Documentazione

Le scelte di progetto, la struttura delle pagine e l'organizzazione dei file sono descritte nel
[Verbale 01 – Impostazione del sito portfolio](docs/verbali-di-riunione/verbale-01.md).

## Provarlo in locale

```sh
python3 -m http.server 8000
```

Poi apri <http://localhost:8000>. Serve un server perché il browser non legge `data/catalogo.json` da file locale.

## Licenza

Il codice (HTML, CSS, JavaScript) è rilasciato con licenza [GNU GPL v3](LICENSE).
Testi, foto, curriculum e certificazioni in `resources/` sono personali e non rientrano nella licenza.
I font in `fonts/` hanno la loro licenza OFL.
