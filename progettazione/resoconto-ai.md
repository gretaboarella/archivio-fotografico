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
