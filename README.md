# Gesture Lab — Web Studio 0.10.1 — Reactive Brushes

Porting della versione 0.8.1 a web app statica/PWA. Il motore pittorico è quello precedente, con Ghost Bleed, Flow Field, simulazione dei materiali e preset JSON. Il renderer a tasselli include anche i tre strumenti reattivi. Nessuna dipendenza npm.

## Strumenti reattivi
Tre pulsanti rapidi vicino al canvas: **Mixing**, **Smudge**, **Scraper**. Sono presenti anche nella libreria nativa e nel menu tipo di pennello. I preset non cambiano la carta. I pulsanti rapidi conservano il colore scelto nella tavolozza.

- Mixing Brush: trasporta una parte del pigmento esistente nella direzione del gesto e deposita il colore caricato attraverso il motore delle setole. La parte mobile si mescola con quella nuova.
- Smudge Brush: redistribuisce la materia senza depositare nuovo pigmento, anche con una riserva del pennello esaurita. Su foglio pulito non produce colore. Può aggiungere acqua. Per lavorare su pigmento asciutto aumentare Riattivazione.
- Scraper Brush: rimuove massa realmente dalle mappe di pigmento, con contatto a grana irregolare. Non disegna bianco. Usare pressione e Interazione più basse per abrasioni delicate.
- Interazione con pigmento: intensità del prelievo/trasporto/rimozione (solo per i tre nuovi strumenti).
- Riattivazione strato secco: porzione di pigmento fissato che può essere mobilizzata da Mixing o Smudge in presenza di acqua; 0 preserva la parte fissata. Non è un parametro dello Scraper.

Prova: velatura gialla, Mixing nero mentre è ancora umida, Smudge ai confini; asciuga alcune zone o l'intero foglio e passa Scraper. Il pulsante **Test mescolanza / abrasione** aggiunge uno studio diagnostico al foglio corrente (meglio partire da foglio vuoto); l'evoluzione viene messa in pausa. `public/reactive-brushes.json` è una raccolta importabile (4 preset, di cui due Smudge). I vecchi preset restano compatibili; i parametri ipotetici del pacchetto v0.10 precedente non sono usati, scegliere i nuovi tipi e parametri effettivi.

## Modello e limiti della 0.10.1
Il trasporto usa estrazione in un passaggio e deposito bilineare nel passaggio successivo, in coordinate globali. Il pigmento mobile conserva i suoi momenti cromatici; il fisso è ancora un composito ottico, non uno stack di strati. L'asportazione assottiglia il composito e non permette di ricostruire esattamente un colore sottostante già fissato. La riattivazione stima il colore del composito fisso. Non è un modello spettrale Kubelka-Munk. Lo Smudge non simula ancora una riserva di contaminazione persistente nel pennello: sposta localmente la materia lungo la direzione del gesto. Non è stata misurata la latenza su hardware reale; gli strumenti reattivi aggiungono calcolo CPU. Il demo è un test funzionale, non una riproduzione estetica del quadro.

## Verifiche nuove
- Chromium headless, risorse HTML/JS caricate in memoria: tre pulsanti, import dei quattro preset, apertura progetto legacy, demo, ricostruzione pixel-identica del nuovo progetto dopo rendering completo; nessun errore JS osservato.
- Smudge: zero pigmento nuovo e conservazione della massa; Mixing: deposita e trasferisce pigmento esistente; Scraper: massa asportata coerente con la differenza sulla carta.
- Renderer CLI a 250 × 180 px: output identico con tasselli 64 e 128; errore di massa netto inferiore a 1.4e-12. Non validato a dimensioni di stampa maggiori con i nuovi strumenti.
- `test-results.json` contiene le misure; `studio_giallo_nero.png` è il rendering diagnostico, `public/reactive-example.json` il progetto usato per il test di replay e tasselli. Il browser blocca localhost; PWA/offline, API HTTP della versione nuova e deploy Vercel non rivalidati.

## Avvio locale (Windows)
1. Installa Node.js 20 o successivo.
2. Estrai l'archivio e avvia `avvia-web.bat` (oppure `npm start` dalla cartella estratta).
3. Apri **http://127.0.0.1:4173/** in Chrome/Edge. Il server ascolta solo in loopback. Non chiudere la console mentre stampi.
4. Apri un progetto esistente oppure disegna; puoi salvare una bozza nel browser e riprenderla, o esportare il JSON come backup.
5. In Studio / Progetto > Stampa fine art, imposta la larghezza e i DPI e premi Renderizza PNG sul PC. Il server lancia il renderer a tasselli in un processo Node separato. Per formati grandi servono spazio temporaneo su disco e tempo di calcolo. Non interrompere la scheda durante l'esportazione. Una sola stampa alla volta.

## Pubblicazione su Vercel
Carica la cartella estratta in un repository Git (la root deve contenere `vercel.json`, `package.json` e `public/`). Importa il repository in Vercel, seleziona il preset **Other** se richiesto. Non serve un build: output directory `public`. La configurazione è inclusa. In alternativa, dalla root, con CLI Vercel già installata e autenticata, `vercel --prod`. Il deploy non è stato eseguito né verificato su Vercel.

La versione pubblicata è completamente statica: l'elaborazione pittorica avviene nel browser e i file dei progetti non sono inviati a un server. Su Vercel non è disponibile il pulsante di stampa locale; esporta il progetto e scarica il pacchetto del renderer oppure aprilo nella versione localhost. Non esporre `server.mjs` su Internet: è un servizio per il proprio PC, non un backend multiutente.

## PWA e dati locali
Il manifest, le icone e il service worker sono inclusi. Dopo la prima apertura online, il service worker mette in cache i file dell'app. Usa il comando di installazione del browser se disponibile. Per la PWA occorre HTTPS o localhost; aprire direttamente index.html non è sufficiente. Le bozze (una per origine) usano IndexedDB; i preset conservano la chiave localStorage della 0.8.1. Dati di localhost, Vercel e file HTML sono distinti; esporta/importa i JSON per trasferirli. Nessun account o sincronizzazione. Se cancelli i dati del sito puoi perdere la bozza e i preset, quindi conserva backup JSON. Il salvataggio della bozza è manuale.

## Ricostruzione
Il replay esegue le ricette e i campioni registrati in ordine, con il motore originale. Apertura supportata per gesture-lab-project versione 1, foglio logico 1000x720. I progetti creati dalla 0.8/0.8.1 sono compatibili se completi e validi. Il ripristino usa la qualità di lavoro attuale; usare la stessa qualità e lo stesso backend per avvicinarsi alla preview originale. La ricostruzione è deterministica nei test, ma non garantisce identità con il canvas originale per tutti i progetti: il recorder precedente accorpa gli eventi temporali e i backend GPU/CPU possono differire. Il renderer di stampa resta CPU; l'invarianza fra risoluzioni è ancora approssimata. La cronologia di undo non viene ripristinata. I preset JSON sono distinti dai progetti JSON.

## Test storici della 0.9 (non ripetuti integralmente)
- Syntax check JS/Node.
- Chromium headless con HTML e script caricati in memoria: apertura del progetto esempio (9 eventi, 2 gesti); nuova ricostruzione dello stesso progetto esportabile: PNG identico; nessun errore JavaScript osservato.
- HTTP locale: endpoint health e render su progetto esempio, PNG 200×144 con DPI 299.9994, validato tramite Pillow.
- Non verificati end-to-end: installazione PWA, service worker offline, IndexedDB, apertura su Vercel, navigazione localhost da Chromium (bloccata dalle regole dell'ambiente), dispositivi touch reali.
- Il motore non è stato spostato in Web Worker: la latenza del disegno è quella della 0.8.1. Usare Studio 1× per lavorare, poi il renderer nativo per la stampa.

`print/` contiene il renderer e il progetto di esempio. Per CLI: `node print/render-print.mjs gesture-project.json opera.png --width 7000 --tile 256 --cache 12 --dpi 300`. Limite software: 15000 pixel per lato, non una garanzia prestazionale. PNG RGB 8 bit sRGB, no ICC specifici. Le istruzioni e le misure del motore originale sono in `README-motore.md`.
