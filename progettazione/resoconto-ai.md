# Resoconto delle sessioni — Archivio fotografico di viaggio

## Sessione 1 — Impostazione del progetto, architettura HTML/CSS/JS e GitHub Pages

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

---

## Sessione 2 — Integrazione foglio Google CSV, caricamento foto e griglia multi-card

### Che cosa è stato chiesto
- Collegare l'archivio fotografico a un foglio Google pubblicato come CSV con gestione completa dei quattro stati dell'interfaccia e apertura di schede informative per le fotografie.

### Che cosa è stato usato, modificato o scartato
- **Usato:** fetch HTTP verso il CSV pubblicato di Google Sheets (`archivio-fotografico`, scheda `fotografie`), parser CSV lato client in `app.js`, griglia a colonne verticali indipendenti (`.griglia-colonne` e `.colonna-archivio`) con spaziatura uniforme (`--spazio-colonna: 20px`).
- **Modificato:** implementata la lettura e il parsing dei campi (`id`, `titolo`, `rullino`, `luogo`, `latitudine`, `longitudine`, `opera`, `immagine`, `alt_testo`, `fonte_licenza`), la gestione dei quattro stati (*caricamento*, *dati presenti*, *nessun dato*, *errore*) e l'apertura simultanea di più schede espanse inserite direttamente nel flusso della colonna.
- **Scartato:** calcoli manuali di spostamento su CSS Grid.

### Come è stato verificato
- Verifica del comportamento con aperture multiple di card in ordine non sequenziale, ridimensionamento della viewport e wrapping dei testi lunghi (coordinate, fonte/licenza).

### Quali problemi sono stati risolti
- Eliminati sovrapposizioni, buchi e spaziature disomogenee nella stessa colonna durante l'apertura di più schede.
- Sistemato il wrapping dei campi testuali lunghi per evitare fuoriuscite dai bordi della scheda.

---

## Sessione 3 — Palette cromatica riassuntiva del rullino nell'archivio

### Che cosa è stato chiesto
- Aggiornare la palette colori riassuntiva del rullino nella pagina dell'archivio (`index.html`, `stile.css`, `app.js`), definendo disposizione, proporzioni, tipografia e stile del riquadro.

### Che cosa è stato usato, modificato o scartato
- **Usato:** estrazione cromatica dalle immagini in `app.js`, riquadro a quattro campioni uniti (`gap: 0`) in `stile.css`, font **Inter** maiuscolo (`text-transform: uppercase`) con calcolo automatico del contrasto del testo in base alla luminanza dello sfondo e copia negli appunti al clic.
- **Modificato:** rimosso il titolo sopra i campioni lasciando il riquadro unificato, estesa la larghezza al 100% del contenitore e ridotta progressivamente l'altezza fino a `clamp(72px, 10.5vw, 115px)`.

### Come è stato verificato
- Controllo visivo di proporzioni, contrasto del codice esadecimale e copia del colore negli appunti.

### Quali problemi sono stati risolti
- Allineato il riquadro palette alla larghezza della colonna del contenitore mantenendo un'altezza compatta e leggibile.

---

## Sessione 4 — Pagina luoghi, paginazione e compattazione del layout

### Che cosa è stato chiesto
- Impostare la mappa su `luoghi.html`, risolvere gli errori sui tile cartografici, introdurre la paginazione per la lista dei luoghi per città e compattare l'altezza di mappe e colonne laterali.

### Che cosa è stato usato, modificato o scartato
- **Usato:** Leaflet con tile layer raster CARTO **`voyager`** (`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5r86_1_80308d2517416f0f024637b1`), log degli errori `tileerror` e vista paginata dei luoghi con controlli **Indietro / Avanti** e indicatore `1 / N`.
- **Modificato:** configurato il tile layer CARTO `voyager`, aggiunta la paginazione dinamica in base all'altezza della mappa con ricalcolo su `resize` e collegamento alla selezione di marker/scatti, rimosse le regole CSS duplicate in coda a `stile.css` e impostate altezze compatte (`290px` per città, `330px` generale su desktop e colonna luoghi allineata).
- **Scartato:** endpoint CARTO `positron` che restituiva `404 Not Found` e regole CSS ridondanti a fine foglio.

### Come è stato verificato
- Controllo del caricamento dei tile in console, della paginazione dei luoghi e della visibilità dei controlli sia nell'anteprima di VS Code sia nel browser esterno.

### Quali problemi sono stati risolti
- Risolti i `404 Not Found` dei tile cartografici passando a CARTO `voyager`.
- Allineata l'altezza della colonna luoghi a quella della mappa e resa coerente la visualizzazione dei pulsanti di navigazione tra VS Code e browser esterno.

---

## Sessione 5 — Migliorie alla mappa, interazioni, Wikipedia e sovrapposizione con l'header

### Che cosa è stato chiesto
- Migliorare le interazioni della mappa e della pagina luoghi (toggle di selezione/deselezione dei luoghi, navigazione bidirezionale con l'archivio, pannelli/card uniformi grigio scuro `#3a3a42` con testo chiaro `#FFFFF5`), integrare l'API REST di Wikipedia con titolo `"Informazioni sul luogo"`, etichetta `"Contesto"` e licenza visibile, aggiornare `dati/SCHEMA.md` e risolvere la sovrapposizione dei controlli di Leaflet sull'header durante lo scroll.

### Che cosa è stato usato, modificato o scartato
- **Usato:** API REST di Wikipedia (`https://it.wikipedia.org/api/rest_v1/page/summary/{titolo}`) con gestione autonoma dei quattro stati (*caricamento*, *dati*, *nessun dato*, *errore*) e attribuzione *Fonte: Wikipedia · Licenza: CC BY-SA*; link bidirezionali tramite hash (`index.html#foto-...` e `luoghi.html#mappa-...`); azioni `scopri` e `Apri su Google Maps ↗` nel riquadro dettaglio.
- **Modificato:**
  - In `app.js`: aggiunto il toggle per deselezionare un luogo ricliccando sullo stesso pulsante della lista e nascondere il riquadro dettaglio; impostato il titolo `"Informazioni sul luogo"` e l'etichetta `"Contesto"` nella card Wikipedia; aggiunta la navigazione bidirezionale tra schede dell'archivio e mappe/punti di interesse.
  - In `stile.css`: applicato il riempimento grigio scuro (`#3a3a42`) con testo chiaro (`#FFFFF5`) ai pannelli dei luoghi (`.colonna-luoghi-pannello`), ai pannelli mappa (`.mappa-pannello`) e al riquadro `.box-wikipedia`; alzato `.header-sito` a `z-index: 1200` e isolato `.mappa-archivio` (`position: relative; z-index: 1; isolation: isolate;`) per evitare che l'attribuzione e i controlli di Leaflet coprano l'header durante lo scorrimento.
  - In `dati/SCHEMA.md`: allineato lo schema completo ai campi in uso, alle relazioni per città, ai link bidirezionali e all'integrazione con l'API Wikipedia.
- **Scartato:** l'etichetta `"API"` nel badge del riquadro Wikipedia (sostituita con `"Contesto"`) e il nome della città come titolo fisso della card Wikipedia (sostituito con `"Informazioni sul luogo"`).

### Come è stato verificato
- Verifica visiva dello scorrimento sulla pagina luoghi dopo aver rilevato la sovrapposizione dell'attribuzione Leaflet (`Leaflet | © OpenStreetMap contributors © CARTO`) sulle voci `ARCHIVIO` e `LUOGHI` dell'header, oltre al controllo di toggle di selezione, riquadri grigio scuro e schede Wikipedia.

### Quali problemi sono stati risolti
- Eliminata la sovrapposizione tra i controlli/attribuzioni della mappa Leaflet e l'header `sticky` durante lo scroll (`z-index: 1200` sull'header e `isolation: isolate; z-index: 1;` su `.mappa-archivio`).
- Permessa la deselezione pulita di un luogo cliccando nuovamente sul pulsante attivo della lista, chiudendo il riquadro dettaglio e i popup associati.

## Sessione 6 — Inversione cromatica di Luoghi, pulizia testi/conteggi e rifinitura allineamenti

### Che cosa è stato chiesto
- Personalizzare la pagina `luoghi.html` invertendo i colori rispetto all'archivio (`#1e1e24` come sfondo generale e `#FFFFF5` per i riquadri/elementi interni), uniformare i footer a `"Archivio fotografico di Greta Boarella"`, ripulire il riquadro Wikipedia (bordo superiore simmetrico e rimozione del badge `"Contesto"`), rimuovere il titolo di città dalle singole sezioni e posizionare il contatore delle foto della città allineato al bordo inferiore dei pulsanti filtro.
- Rimuovere i numeri identificativi/conteggi dalle liste luoghi delle città, dai popup e dalle descrizioni della mappa generale e dall'intestazione del contatore riassuntivo.
- Allineare la distanza verticale del numero di foto delle città specifiche dalla mappa a quella del contatore della mappa riassuntiva, fornendo i codici completi aggiornati di `luoghi.html`, `stile.css` e `app.js`.

### Che cosa è stato usato, modificato o scartato
- **Usato:** classe `.tema-luoghi-invertito` su `luoghi.html`, variabili CSS condivise in `stile.css`, logica Leaflet/CARTO, paginazione per città e helper di formattazione (`pulisciTitoloLuogo`) in `app.js`.
- **Modificato:**
  - In `luoghi.html`: applicato il tema invertito, mantenuta la barra filtro città con `#conteggio-citta-attiva` e aggiornato il footer a `"Archivio fotografico di Greta Boarella"`.
  - In `stile.css`: configurata `.barra-citta-luoghi` con `align-items: flex-end`, compensazione ottica su `.conteggio-mappa-citta` (`line-height: 1; padding-bottom: 0.1rem;`) e spaziatura inferiore (`margin-bottom: 0.75rem`, con `margin-bottom: 0` su `.selettore-luoghi-sezione`) per pareggiare la distanza dalla mappa rispetto a `.intestazione-sezione-mappa`; rifiniti bordo superiore simmetrico e rimozione del badge nel riquadro Wikipedia; allineati i footer tra le pagine.
  - In `app.js`: rimossi i conteggi foto dai popup, dal riquadro di dettaglio e dall'intestazione della mappa generale; introdotto `pulisciTitoloLuogo` per ripulire i titoli visualizzati in lista, popup e box di dettaglio delle singole città.
- **Scartato:** allineamento verticale centrato (`align-items: center`) per `#conteggio-citta-attiva` rispetto ai pulsanti città, badge `"Contesto"` nel box Wikipedia e visualizzazione dei conteggi foto/prefissi numerici nei popup e nelle descrizioni della mappa.

### Come è stato verificato
- Controlli visivi tramite screenshot dell'interfaccia di `luoghi.html` (allineamento inferiore del contatore rispetto ai pulsanti, distanza dalla mappa, popup e box di dettaglio) e revisione dei codici completi forniti per `luoghi.html`, `stile.css` e `app.js`.

### Quali problemi sono stati risolti
- Allineato il numero di foto della città al bordo inferiore dei pulsanti di selezione e resa omogenea la distanza verticale dalle mappe tra sezione riassuntiva e sezioni città.
- Chiarito che le stringhe residue nello screenshot (come `r01-03 — Veduta sui tetti 01`) provenivano dai campi `id`/`titolo` del CSV e non dal contatore di foto, applicando la pulizia lato client in `app.js`.

## Sessione 7 — Footer uniforme, contesto Wikipedia contestuale al luogo e fallback Wikidata con filtro geografico

### Che cosa è stato chiesto
- Uniformare il footer `"Archivio fotografico di Greta Boarella"` su tutte e tre le pagine (`index.html`, `luoghi.html`, `about.html`) e fornire i codici completi aggiornati (`index.html`, `luoghi.html`, `about.html`, `stile.css`, `app.js`) a ogni risposta.
- Valutare e implementare il passaggio da informazioni generiche sulla città a informazioni contestuali sul luogo specifico al clic su una foto/marker in `luoghi.html`, mantenendo la scheda della città quando nessuno scatto è selezionato o dopo la deselezione.
- Aggiungere fonti alternative quando Wikipedia italiana non trova una voce, provando l'integrazione con **Wikidata** e la contestualizzazione sulla città (es. *Chiesa di San Nicola* a Praga anziché omonimi come Tallinn).

### Che cosa è stato usato, modificato o scartato
- **Usato:** API REST di Wikipedia (`it.wikipedia.org` e fallback `en.wikipedia.org` tramite sitelink), API pubblica di **Wikidata** (`wbsearchentities` e `wbgetentities` con `origin=*`), proprietà geografica `P625`, formula di distanza Haversine (`calcolaDistanzaKm`), controllo testuale `testoCorrispondeACitta` e licenze dinamiche nel footer del box (`CC BY-SA` per Wikipedia, `CC0` per Wikidata).
- **Modificato:**
  - In `index.html`, `luoghi.html` e `about.html`: allineato il `<footer class="footer-sito">` con `"Archivio fotografico di Greta Boarella"` su tutte e tre le pagine.
  - In `app.js`: introdotte `creaCandidatiTitoloWikipediaLuogo`, `cercaFallbackWikidata`, `caricaContestoWikipediaLuogo` e il ripristino automatico a `caricaContestoWikipediaCitta` alla deselezione o al cambio città; aggiunti filtri anti-omonimia (verifica della città nell'estratto/etichetta e scarto di entità Wikidata oltre i 50 km dalle coordinate dello scatto) e gestione dei token di richiesta (`data-wiki-token`) per evitare sovrascritture asincrone.
- **Scartato:** rimozione totale del contesto generico sulla città allo stato iniziale (scelta di mantenerlo come stato predefinito/di ritorno) e scraping diretto da siti terzi (non praticabile in modo affidabile lato browser per vincoli CORS).

### Come è stato verificato
- Revisione dei blocchi HTML aggiornati per i footer e controllo del flusso di fallback in `app.js` tra Wikipedia IT, sitelink/descrizioni Wikidata, verifica città e distanza geografica.

### Quali problemi sono stati risolti
- Allineato il testo del footer su `index.html`, `luoghi.html` e `about.html` (precedentemente presente solo su `about.html`).
- Ridotto il rischio di disambiguazioni errate (come omonimi fuori città) combinando contesto cittadino, sitelink multilingua di Wikidata e controllo di prossimità tramite coordinate `P625`.
