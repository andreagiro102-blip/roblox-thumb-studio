# La prova con un modello piccolo

Serve a rispondere a una domanda: lo strumento aiuta anche un modello debole, o funziona solo con i migliori?

## Come si ripete

1. Avvia lo studio con `npm start` e collega l'agente.
2. Apri una conversazione nuova per ogni richiesta, con il modello al livello più basso.
3. Incolla la richiesta così com'è. Non aiutare il modello e non ritoccare il risultato.
4. Guarda il PNG esportato. Il punteggio del controllo conta i difetti noti, non la bellezza: anche due delle copertine della 7.1 qui sotto prendevano 100.

A ogni richiesta aggiungi: *"Usa solo gli strumenti MCP bloxthumb-studio (lo studio è già aperto). Lavora da solo senza farmi domande e quando sei soddisfatto esporta il PNG."*

| Nome | Richiesta |
| :--- | :--- |
| obby | Crea una copertina 16:9 per il mio gioco Roblox 'Volcano Escape', un obby dove scappi dalla lava che sale. |
| pets | Crea una copertina 16:9 per il mio gioco Roblox 'Pet Paradise', un simulatore allegro dove collezioni animali rari. |
| horror | Crea una copertina 16:9 per il mio gioco Roblox 'Haunted School', un horror dove di notte scappi da un mostro in una scuola. |
| icon | Crea un'icona quadrata 1:1 per il mio gioco Roblox 'Ninja Legends War', un gioco di combattimento tra ninja. |
| tycoon | Crea una copertina 16:9 per il mio gioco Roblox 'Pizza Tycoon', dove costruisci la tua pizzeria e diventi ricco. |
| detail | Crea una copertina 16:9 per il mio gioco Roblox 'Sky Pirates': isola tropicale al tramonto, un pirata a SINISTRA con la spada, un drago rosso, titolo azzurro, etichetta 'BETA'. |

## La 9.0 con Claude Haiku 5.5, dicembre 2026

Una sola immagine per richiesta, dalla riga di comando. Alla richiesta era aggiunto solo quale comando usare, dov'è la guida e di esportare il PNG.

| | Tempo | Token scritti | Comandi dello studio |
| :--- | :--- | :--- | :--- |
| obby | 45 s | 1.907 | 5 |
| pets | 59 s | 1.854 | 6 |
| horror | 61 s | 2.820 | 7 |
| icon | 51 s | 2.415 | 8 |
| tycoon | 82 s | 3.904 | 8 |
| detail | 75 s | 3.786 | 10 |

![obby, pets e detail: 8.0 a sinistra, 9.0 a destra](media/small-model.jpg)

![horror, tycoon e icon con la 9.0](media/small-model-other.jpg)

I tempi sono gonfiati: le sei prove giravano insieme su un computer senza scheda grafica, dove ogni immagine richiede 10-30 secondi di calcolo. In pets e horror un'anteprima è scaduta per questo e il modello l'ha richiesta di nuovo; dopo la prova l'attesa massima è stata allungata.

Con la 8.0 lo stesso modello aveva provato obby, pets e detail: circa 18 secondi l'una con 2-5 comandi, quindi più in fretta, ma con immagini molto peggiori. In detail ha rispettato tutti i vincoli in entrambe le versioni.

La 9.0 **non** è stata provata con Gemini Helium.

## La 8.0 con Gemini Helium, dicembre 2026

Gemini Helium (low) tramite Antigravity, una copertina per richiesta.

| | 7.1 | 8.0 |
| :--- | :--- | :--- |
| obby | 56 s, 7.340 token, 11 chiamate | 26 s, 1.292 token, 2 chiamate |
| pets | 57 s, 9.140 token, 12 chiamate | 19 s, 1.557 token, 3 chiamate |
| horror | 51 s, 8.865 token, 13 chiamate | 16 s, 1.368 token, 3 chiamate |

Le richieste icon, tycoon e detail sono state provate solo con la 8.0, quindi non hanno un confronto. In detail il modello ha rispettato tutti i vincoli. In icon ha visto da solo che la lama usciva dal bordo e ha spostato il personaggio.

## Limiti

- Una sola copertina per richiesta: mostra una differenza evidente, non misura una percentuale di successo.
- Le richieste erano note mentre le versioni 8 e 9 venivano migliorate, quindi possono favorirla.
- Il giudizio sull'aspetto è a occhio.
