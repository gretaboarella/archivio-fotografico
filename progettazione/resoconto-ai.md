## Sessione 1

### Che cosa è stato chiesto
- Lettura e riassunto dei requisiti del progetto d'esame *Ipermedia e AI* dal PDF di consegna.
- Chiarimenti sulle librerie da CDN, sull'idea di un archivio di rullini e fotografie di viaggio con luoghi, opere e palette cromatica estratta dalle immagini, e sull'aggiunta di una pagina per i luoghi/mappa.
- Guida passo-passo per creare la repository pubblica `archivio-fotografico` su GitHub, attivare GitHub Pages, clonare in VS Code e impostare le pagine (`index.html` come archivio, `about.html` e `luoghi.html`) con barra di navigazione divisa in tre (`about` a sinistra, `archivio` al centro, `luoghi` a destra) in maiuscolo con `Space Mono`, header `sticky` che si riduce allo scroll, palette `#FFFFF5` e `#1e1e24`, caratteri `Archivo` e `Inter` e layout responsive.

### Che cosa è stato usato, modificato o scartato
- **Usato:** HTML, CSS e JavaScript puri (senza framework, `npm`, Node.js o compilazione), variabili CSS nel foglio condiviso `stile.css`, colori `#FFFFF5` (sfondo chiaro) e `#1e1e24` (sfondo scuro), font Google Fonts `Archivo`, `Inter` e `Space Mono`, struttura a tre pagine (`index.html`, `about.html`, `luoghi.html`) e documentazione prevista (`README.md`, `dati/SCHEMA.md`, `progettazione/moodboard.pdf`, `progettazione/resoconto-ai.md`).
- **Modificato:** impostata la pagina Archivio in `index.html` con tema scuro, creata `about.html` al posto della vecchia Home, ridisegnato l'header a tre colonne senza bordo inferiore e con riduzione di altezza e dimensione carattere durante lo scroll tramite classe `.is-scrolled` in `stile.css` e `app.js`, adattata la griglia responsive (`minmax(0, 1fr)`, breakpoint a `600px` e `1024px`, gestione schermi stretti fino a `360px`).
- **Scartato:** uso di framework o strumenti di build (`npm`, Node.js), cartelle separate per CSS e JS (scelta di tenere `stile.css` e `app.js` nella cartella principale aggiornando i percorsi negli HTML).

### Come è stato verificato
- Controllo visivo nell'anteprima in VS Code durante le modifiche a pagine, percorsi e stili.
- Verifica dell'allineamento dell'albero dei file in VS Code rispetto ai collegamenti HTML e ai percorsi richiesti dalla consegna.

### Quali problemi sono stati risolti
- Chiarito perché GitHub Pages risultava disabilitato all'inizio (repository ancora vuota prima del primo push).
- Allineati i percorsi dei file (`stile.css`, `app.js`, `README.md`, `dati/SCHEMA.md`, `progettazione/`) con i riferimenti negli HTML.
- Risolto il blocco di `position: sticky` sull'header sostituendo `overflow-x: hidden` su `html, body` con `overflow-x: clip` su `body` e mantenendo `html` libero.


## Sessione 2 — Integrazione foglio Google CSV, caricamento foto e griglia multi-card

### Attività svolte
- **Collegamento al foglio Google e parsing CSV (`app.js`)**: configurata la fonte dati tramite Google Sheets pubblicato in formato CSV (`archivio-fotografico`, scheda `fotografie`) con campi strutturati (`id`, `titolo`, `rullino`, `luogo`, `latitudine`, `longitudine`, `opera`, `immagine`, `alt_testo`, `fonte_licenza`) e implementato il parser CSV lato client con gestione dei quattro stati dell'interfaccia (caricamento, dati presenti, nessun dato, errore).
- **Interazione con le fotografie e schede informative espansive**: implementata l'apertura di schede informative per ogni fotografia dell'archivio, consentendo l'apertura simultanea di più card e la chiusura individuale tramite pulsante dedicato.
- **Risoluzione dei bug di layout e delle spaziature multi-card (`index.html`, `stile.css`, `app.js`)**:
  - Superati i limiti dei calcoli manuali di spostamento su CSS Grid (che causavano sovrapposizioni, buchi quando si aprivano schede in ordine non sequenziale e spaziature disomogenee nella stessa colonna).
  - Riorganizzata la griglia dell'archivio in colonne verticali indipendenti (`.griglia-colonne` e `.colonna-archivio`, responsive a 1, 2 e 3 colonne) con spaziatura uniforme (`--spazio-colonna: 20px`) e inserimento della card espansa direttamente nel flusso della colonna.
  - Ridotti i ricalcoli ridondanti e sistemato il wrapping dei campi testuali lunghi (come fonte/licenza e coordinate) affinché non sforino dai bordi della scheda anche con più card aperte contemporaneamente.

### Prossimi interventi pianificati
- Verificare e uniformare la scalatura responsiva delle immagini al ridursi della viewport (evitando ritagli indesiderati).
- Aggiungere un pulsante per chiudere tutte le schede aperte contemporaneamente.
- Introdurre una modalità per visualizzare la fotografia ingrandita.
- Proseguire con la realizzazione e l'integrazione di `about.html` e `luoghi.html`.

# Resoconto 3 — Archivio fotografico (Praga)

## Obiettivo
Aggiornare la palette colori riassuntiva del rullino nella pagina dell'archivio (`index.html`, `stile.css`, `app.js`), definendo disposizione, proporzioni, tipografia e stile del riquadro.

## Modifiche principali
- **Posizionamento e struttura:** i campioni colore sono stati collocati sotto il titolo **Palette colori** e successivamente il titolo è stato rimosso lasciando il riquadro con i 4 rettangoli uniti (`gap: 0`).
- **Tipografia e contrasto:** i codici esadecimali `#` usano il font **Inter** in stampatello maiuscolo (`text-transform: uppercase`) all'interno di ciascun rettangolo, con calcolo automatico del colore del testo in base alla luminanza dello sfondo e copia negli appunti al clic.
- **Larghezza e altezza:** il riquadro della palette è stato portato a tutta la larghezza del contenitore (`width: 100%`) con altezza compatta ridotta progressivamente fino a `clamp(72px, 10.5vw, 115px)`.

## Stato attuale
- Layout, stili e script della palette nella pagina archivio (`index.html`, `stile.css`, `app.js`) aggiornati e pronti per il commit.
- Prossimi passi pianificati: sviluppo di `about.html` e `luoghi.html`.

# Resoconto 3 — Pagina luoghi e sistemazione archivio

## Mappa CARTO
- Ripristinata la configurazione iniziale della mappa prima delle modifiche allo stile.
- Impostato l'endpoint CARTO raster **`voyager`** (`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5r86_1_80308d2517416f0f024637b1`) con chiave API `cb1_5r86_1_80308d2517416f0f024637b1`, risolvendo i `404 Not Found` legati a `positron`.
- Aggiornato `app.js` con tile layer CARTO `voyager` e log degli errori di caricamento tile.

## Paginazione dei luoghi e tasti avanti/indietro
- Sostituita la lista verticale lunga dei luoghi per città in `app.js` con una vista paginata e pulsanti **Indietro / Avanti**, indicatore `1 / N` e calcolo degli elementi per pagina in base all'altezza del riquadro mappa.
- Collegata la selezione di marker/scatti alla pagina corrispondente della lista e aggiunto il ricalcolo su `resize`.
- Aggiornato `stile.css` per allineare l'altezza del pannello luoghi alla mappa e far comparire i tasti anche sul browser esterno oltre che nell'anteprima di VS Code.

## Compattazione dell'altezza di mappa e colonna laterale
- Pulite le regole CSS duplicate in coda a `stile.css` e ridotta l'altezza eccessiva di mappe e colonna laterale.
- Consegnato `stile.css` aggiornato con mappe più compatte (`290px` per città, `330px` generale su desktop) e colonna luoghi allineata in altezza (`304px`) con i pulsanti di navigazione.
