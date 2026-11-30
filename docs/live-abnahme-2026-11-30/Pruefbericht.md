# Live-Abnahme des produktiven B2C-Shops

30. November 2026 · Öffentlicher Shop www.outlet46.de · Windows-Chrome mit isolierten Gastdaten

## Ergebnis

**Pluginset 428 liefert den geprüften B2C-Stand aus. Alle acht Kaufeinstiege erzeugten bestätigte Positionen.** Checkout-CSS v12 beseitigt den mobilen Überlauf in allen fünf geforderten Breiten. Für die geprüften Kundenwege wurde kein kritischer Theme-Funktionsfehler nachgewiesen. Zeitweise langsame Seitenantworten, eine sichtbare Layoutverschiebung im Messfenster und externe Fehlermeldungen bleiben für die Betriebsbeobachtung relevant.

## Auslieferung

Öffentliche Navigation ohne Vorschauparameter, CDN-Pfade im Dokument und geladene Netzwerkressourcen weisen auf Pluginset **428**. In den erfassten Theme-Ressourcen erschien ausschließlich diese Nummer. 16 von 16 CDN-Dateien lieferten HTTP 200 und die lokal erwartete SHA-256-Prüfsumme. Darunter sind die zehn aktuellen Assets und sechs historische Pfade. Die vollständigen Prüfsummen und Bytezahlen stehen in den [Messdaten](Messwerte.json).

| Aktuelles Asset | Version | SHA-256, erste 12 Zeichen |
| --- | --- | --- |
| css/checkout.min.css | 12 | 6620bcf5a269 |
| css/main.min.css | 9 | 5fd3576a5b1f |
| js/cat.min.js | 5 | 10ad69732d63 |
| js/core.min.js | 43 | eb3429ee14a5 |
| js/facets.min.js | 2 | a25b05895248 |
| js/item.min.js | 6 | 5b7d72e49eea |
| js/jquery-3.7.1.min.js | 1 | fc9a93dd241f |
| js/magiczoom.min.js | 1 | 1e23342e3981 |
| js/main.min.js | 4 | 87e6d49e7c73 |
| js/vue.min.js | 4 | 2e6aba92bf5e |

Lokale Referenz ist develop bei `2d998ed148e93fd688fe82d960ea27c3d93b4fe7`, Pluginversion `1.0.7`. Der öffentliche Shop legt den Deployment-Commit, die Backend-Pluginversion und das PlentyONE-Kompilierprotokoll nicht offen. Für die veröffentlichten Assets besteht Bytegleichheit. Historische Dateien wurden über ihre bisherigen Namen ohne Versionsparameter abgerufen.

## ShopBooster und Trennung der Gäste

Die Messung wertet den Plenty-Header `x-plenty-cache: hit` als Treffer. CloudFront und die Browsercache-Direktive werden separat protokolliert. Startseite, deutsche Kategorie, kategorischer Markenfilter, die englische und französische Kategorie sowie die öffentliche Merklistenhülle zeigten Hits. Eine Kategorieantwort mit geändertem Gastkontext trug `private, no-store`. Suche, Kasse und gefüllter Warenkorb waren in den Stichproben privat.

| Zusätzlicher direkter GET ohne Sitzung | HTTP | Plenty-Cache | Cache-Control | Währung im Kopf |
| --- | --- | --- | --- | --- |
| /60x100cm-chenille-badteppich-aus-mikrofaser-mit-antirutsch-beschichtung-superweich-saugfaehig-grau-anthrazit/a-2351867/ | 200 | hit | no-cache | EUR |
| /marken-online-outlet/goezze/ | 200 | kein Treffermerkmal | must-revalidate, no-store, private | EUR |
| /alle-artikel/?currency=CHF | 200 | kein Treffermerkmal | must-revalidate, no-store, private | CHF |

Im identischen deutschen Kategorieraster enthielt die Hit-Antwort vor und nach der Auswahl durch Gast A jeweils 297.850 Byte. Im geprüften HTML gab es kein bereits aktives Merklistenherz, keinen persönlichen Warenkorbzähler und keine gefüllte Warenkorb-ID-Liste. Nach dem privaten Abgleich sah A ein aktives Herz sowie eine Position für 9,99 €. Der frische Gast B erhielt ebenfalls einen Kategorie-Hit, mit null Positionen und null aktiven Herzen. Je Kategorienavigation lief eine gemeinsame Merklisten-/Warenkorbabfrage bei zwölf Karten. Für die beobachteten Gäste ist die Trennung belegt. Eine Aussage über sämtliche möglichen Cache-Schlüssel lässt sich aus den Stichproben nicht ableiten.

## Performance der öffentlichen Seiten

Je Zeile eine echte Chrome-Navigation, überwiegend 1440 CSS-Pixel, ohne künstliches Throttling. HTML bezeichnet den dekodierten Antwortkörper. DOM und Requests wurden im Beobachtungsfenster um den Seitenaufbau erfasst. LCP und CLS sind Laborstichproben bis zur Erfassung. Der erste Startseitenaufruf umfasst den notwendigen Consent-Dialog. Unterschiedliche Gastzustände, bereits geladene Ressourcen und nachlaufende Einbettungen beeinflussen die Zahlen.

| Seite | Plenty / Antwort | TTFB ms | LCP ms | CLS | HTML KiB | DOM | Requests | JS / Fehlabrufe |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Startseite | hit | 78 | 772 | 0,1642 | 461,9 | 3.405 | 156 | 0 / 0 |
| Alle Artikel | hit | 37 | 152 | 0,0007 | 290,9 | 1.739 | 65 | 0 / 0 |
| Kategorie mit Markenfilter | hit | 40 | 188 | 0,0000 | 284,2 | 1.736 | 59 | 0 / 0 |
| Suche „Schuhe“ | privat | 1.454 | 1.516 | 0,0009 | 291,4 | 1.736 | 68 | 0 / 0 |
| Artikeldetail | privat | 3.514 | 3.636 | 0,0001 | 266,7 | 1.505 | 47 | 0 / 0 |
| Marke GÖZZE | privat | 1.310 | 1.380 | 0,0001 | 259,8 | 1.492 | 49 | 0 / 0 |
| Gefüllte Gastmerkliste | hit | 42 | 704 | 0,0846 | 340,6 | 2.061 | 65 | 0 / 0 |
| Gefüllter Warenkorb | privat | 3.741 | 4.408 | 0,1248 | 370,0 | 2.566 | 89 | 0 / 1 |
| Gastkasse | privat | 3.667 | 3.724 | 0,0565 | 551,0 | 3.104 | 102 | 0 / 0 |
| Katalogseite 2 | privat | 5.839 | 6.020 | 0,0013 | 291,7 | 2.073 | 69 | 0 / 0 |

Im älteren Produktionslauf auf Set 425 hatte dieselbe Kategorie bei drei Aufrufen 138 / 34 / 39 ms TTFB und 304 / 100 / 112 ms LCP, mit 65 / 52 / 52 Requests und ohne Plenty-Treffermarker. Unterschiedliche Cachebedingungen und Messfenster erlauben keine belastbare Verbesserungsaussage. Aktuell fiel die private Katalogseite 2 mit 5,84 s TTFB auf. Die Startseite erreichte in beiden Vergleichsgästen CLS 0,1642. Die Aufzeichnung isoliert die Ursache der Verschiebung nicht.

## Kaufeinstiege und Merkliste

Jede Zeile vergleicht die im Shop gewählte Varianten-ID mit der gespeicherten Warenkorbposition und ihrer Stückzahl. Die Preise sind Stückpreise in EUR. Die letzte Spalte unterscheidet die tatsächlich sichtbare Meldung von einer frühen Abfrage unmittelbar nach der Serverantwort.

| Einstieg | Variante | Menge vorher → nachher | Preis | HTTP | Toast |
| --- | --- | --- | --- | --- | --- |
| Kategorie | 1454758 | 0 → 1 | 9,99 | 201 | früher Messpunkt offen |
| Startseite · LiveShopping | 1452547 | 0 → 1 | 29,99 | 201 | sichtbar |
| Suche | 1454745 | 0 → 1 | 14,99 | 201 | sichtbar bei derselben Variante im Kassen-Nachtest |
| PDP | 1454758 | 1 → 2 | 9,99 | 201 | sichtbar |
| Quickview Variantenwahl | 1452547 | 1 → 2 | 29,99 | 201 | sichtbar |
| Merkliste | 1454758 | 0 → 1 | 9,99 | 201 | sichtbar |
| Warenkorb-LiveShopping | 1450877 | 0 → 1 | 3,99 | 201 | früher Messpunkt offen |
| Nachgeladene Karte | 1454735 | 0 → 1 | 7,99 | 201 | früher Messpunkt offen |

Der Größen-/Farb-Quickview der Winterjacke bestätigte für die Größe XS und die beiden ausgewählten Attribut-IDs dieselbe Variante 1452547 in Merkliste und Warenkorb. Ein Klick auf das bereits rote Herz entfernte die Auswahl ohne Größenpopup. Die Merkliste zeigte bei Variante 1454758 den Verkaufspreis 9,99 € und die UVP 28,95 €. Beim Kauf erschien dort der Warenkorb-Toast. Das Header-Herz war auf Desktop und Mobil sichtbar und hatte den Füllwert `rgb(222, 68, 58)`. Die Erhöhung auf der PDP, die Mengenänderung im Warenkorb, das Löschen einer Position und die Aktualisierung des Headers wurden bestätigt. Für Konto-Login und Logout war kein Testkonto freigegeben.

Die Kategorie lud beim Scrollen von 12 auf 24 Karten nach. Der erste nachgeladene Artikel war kaufbar. Die Markenfacette erzeugte beim ersten Öffnen 232 Checkboxen, beim erneuten Öffnen weiterhin 232. Beim Öffnen und Schließen entstanden null zusätzliche Fetch-/XHR-Aufrufe. Filterübernahme, Sortierung und Seite 2 reagierten auf die Bedienung. Die Livesuche antwortete mit HTTP 200. Die übermittelte Suche und ihre kaufbaren Treffer sind bestätigt, die Zahl sichtbarer Vorschlagslinks konnte der Testselektor nicht zuverlässig bestimmen.

## LiveShopping

Auf der Startseite enthielt das erste gemeinsame Raster sechs Angebote, im Warenkorb waren drei Karten in einem gekennzeichneten Viererspaltenraster sichtbar. Ihre Artikel-IDs lauteten in Anzeigereihenfolge 2351189, 2351148 und 2350135. Bei 1440 px waren die Karten je 346,25 px breit, die Mittelpunkte lagen symmetrisch um die Rastermitte. Die Startseite priorisierte das erste Angebotsbild mit eager/high. Die nachfolgenden Bilder nutzten die verzögerte Einbindung über data-src. Im Warenkorb wurde keine hohe Priorität erzwungen. Eine native Momentaufnahme mit einem und mit vier aktiven Angeboten lag nicht vor.

Beim Kauf der Variante 1450877 stieg der Warenwert ohne Seitenwechsel von 42,96 € auf 46,95 €, die sichtbare Ersparnis von 84,88 € auf 95,88 € und der Header auf fünf Stück. Der Restbetrag bis zum Gratisversand sank von 11,04 € auf 7,05 €. Der lokale Gruppenvertrag nutzt auf der Startseite 1–6 und im Warenkorb 7–10. Das öffentliche Markup belegt das gemeinsame Raster und seine Artikelreihenfolge. Die Angebotskarte im Warenkorb wurde per Quickview gekauft. Ein separater Herz-Klick exakt in diesem Warenkorb-Raster ist offen. Die gespeicherten Twig-Codefelder und die einzelnen Ablaufzeitpunkte sind darin nicht sichtbar.

## Warenkorb, Versand und Gutschein

Die native, sichtbare goldene Amazon-Buttonfläche wurde relativ zur rechten Inhaltsspalte gemessen. Alle erfassten rechten Hauptelemente belegten die jeweilige Spaltenbreite, einschließlich des äußeren PayPal-Buttonframes. Der Reservierungshinweis begann bei jeder Breite bündig zur Artikelkante.

| Viewport px | Spalten px | Anordnung / Abstand | Amazon sichtbar px | Freiraum links / rechts px | Seitenüberlauf px |
| --- | --- | --- | --- | --- | --- |
| 320 | 295 / 295 | gestapelt | 295 | 0 / 0 | 0 |
| 360 | 335 / 335 | gestapelt | 335 | 0 / 0 | 0 |
| 390 | 365 / 365 | gestapelt | 365 | 0 / 0 | 0 |
| 430 | 405 / 405 | gestapelt | 405 | 0 / 0 | 0 |
| 768 | 353,5 / 353,5 | 16 px | 353.5 | 0 / 0 | 0 |
| 1440 | 689,5 / 689,5 | 16 px | 600 | 44.75 / 44.75 | 0 |
| 1920 | 750 / 750 | 16 px | 600 | 75 / 75 | 0 |
| 2560 | 750 / 750 | 16 px | 600 | 75 / 75 | 0 |

Deutschland zeigte bei 39,98 € Warenwert 14,02 € bis zur Grenze von 54 € und 6,99 € Versand. Österreich lieferte 7,99 € Versand und blendete die deutsche Zusage aus. Der Rückwechsel stellte die deutschen Werte wieder her. Die Warenkorbwährung ließ sich über den Shopdialog auf CHF und zurück auf EUR stellen. IO und Ansicht zeigten 42,97 CHF Gesamtbetrag und 6,39 CHF Versand. Ein Warenkorb mit exakt 54,00 € und ein Gutschein, der den rabattierten Betrag unter die Versandfreigrenze drückt, blieben offen.

Der freigegebene Aktionsgutschein mit 99 € Mindestwarenwert ergab bei 111,91 € Warenwert 7,83 € Rabatt und eine Gesamtsumme von 104,08 €, Versand 0 €. Er blieb beim Reload geöffnet und ließ sich entfernen. Die zweite Positionenprüfung ergab sieben Stück zu 14,99 €, zusammen 104,93 €. Gegen die Stück-UVP 39,95 € standen 279,65 € Positions-UVP und 174,72 € Ersparnis. Nach dem Reload mit Gutschein zeigten die sichtbare Warenkorbsumme und IO 97,58 € einschließlich 7,35 € Rabatt. Während der Aktualisierung konnte zunächst noch der vorherige Betrag abgelesen werden. Der genaue Zeitpunkt der Umstellung ohne manuellen Reload ist offen.

Mit leerem Warenkorb verschwand der Sparhinweis vollständig. Bei positivem Vergleichsbetrag erschien er. Ein kaufbarer Artikel mit UVP gleich Verkaufspreis wurde für diesen Test nicht gezielt beschafft. Am Beispiel des deutschen Warenkorbs waren Tastaturfokus und beide Layouts sichtbar. Bei 1440 px lag die Eingabe horizontal, bei 390 px darunter. Der native Schalter erzeugte im isolierten Umschaltfenster 0 Fetch-/XHR-Anfragen.

## Gastkasse und Sprachen

DE, EN, FR, IT und ES lieferten über das Sprachmenü den passenden Katalog. Die übersetzten Kaufaktionen, Facetten und die Suche mit Treffern wurden geprüft. Der spanische Kaufbutton lautet jetzt „Añadir al carrito“. Alle fünf Warenkörbe zeigten die lokalisierte Gutscheineingabe. Die deutsche Kasse ordnete das Feld bei 1920 und 2560 px horizontal an. Auf den schmaleren Kassenlayouts brach es in eine zweite Zeile um. Der Tastaturfokus war in allen erfassten Zuständen sichtbar. In sämtlichen Sprachen war der Platzhalter kürzer als die nutzbare Eingabebreite. Am knappsten war es mobil auf Französisch mit 199 px Text bei 200 px nutzbarer Breite. Auch die fünf Checkout-Routen wurden im angemeldeten Gastkontext mit ihren Sprachkennungen aufgerufen.

| Sprache | Kassenüberschrift des Gutscheinfelds | 1440 / 390 px | Platzhalter | Max. Seitenüberlauf |
| --- | --- | --- | --- | --- |
| de | Gutscheincode einlösen | zweizeilig / zweizeilig | passt in die gemessenen Eingabefelder | 0 px |
| en | Redeem a coupon code | zweizeilig / zweizeilig | passt in die gemessenen Eingabefelder | 0 px |
| fr | Utiliser un code promo | zweizeilig / zweizeilig | passt in die gemessenen Eingabefelder | 0 px |
| it | Applica un codice sconto | zweizeilig / zweizeilig | passt in die gemessenen Eingabefelder | 0 px |
| es | Canjear un código promocional | zweizeilig / zweizeilig | passt in die gemessenen Eingabefelder | 0 px |

Nach dem Schließen des Adressdialogs waren die Checkout-Widgets bedienbar. Die im deutschen Methodenbereich sichtbaren acht Bildflächen einschließlich Versandlogos behielten auf dem Desktop ihre intrinsischen Proportionen bei. Beispiele sind 39,2 × 40 px bei einer Quelle von 50 × 51 px und 43 × 32 px bei einer Quelle von 43 × 32 px. Der mobile Screenshot zeigt die Logozeilen mit sichtbarem Auswahlrahmen im Versandbereich. Zahlungsoptionen wurden für die Sichtprüfung nicht betätigt.

Die Erstanmeldung mit einer reservierten Testadresse führte zur Gastkasse. Der Shop öffnet dort von sich aus das Adressfenster. Die Adressfelder blieben leer. Beim ersten Versuch traf der Prüfselektor auf der Anmeldeseite den Passwort-zurücksetzen-Dialog und betätigte „Weiter“ mit einer nicht zustellbaren example.invalid-Adresse. Der Versuch diente anschließend weder als Gast- noch als Checkout-Nachweis. Der folgende Gastzugang wurde anhand des tatsächlichen Gastformulars und der erreichten Kassen-URL verifiziert.

## Tracking

Der aktuelle lokale Vergleich mit main `259a6c0d` ergab für idealo, die vier Adtraction-Programme, den Referrer-Tracker und den Dispatcher identische Dateien. Der vorhandene lokale Empfängertest belegt bytegetreue Ausgabe einschließlich Parameterreihenfolge und Sonderzeichen, 56/56 Kernvergleiche sowie je 70 Empfängervergleiche unter Twig 2 und Twig 3. Zusätzlich bestanden je Engine zwölf Google-Ads-/Newsletter2Go-Vergleiche. Salenti, die dataLayer-Änderungen und der separate Google-/Newsletter2Go-Endpunkt sind im bestehenden [lokalen Prüfnachweis](../../.cache/gesamt-audit-20261128/B2C-Pruefbericht.md) einzeln beschrieben. Öffentlich waren GTM-Einbindung, der Produkt-ID-Push auf der PDP und der Warenkorb-dataLayer sichtbar. Es galt die Consent-Auswahl „Nur Notwendige“. Conversion-Ziele waren im Testbrowser gesperrt. Die produktiven Bestellbestätigungs-Templates, ihre Sonderzeichen und externe Empfänger bleiben ohne reale Bestellung öffentlich nicht byteweise verifizierbar.

## SEO im ausgelieferten HTML

Titel und Canonical standen auf den repräsentativen Seiten bereits im HTML. Startseite, Kategorie, Marke und PDP lieferten INDEX,FOLLOW, fünf Sprachalternativen und x-default. Die PDP enthielt valides Product-JSON-LD mit 9.99 EUR und InStock. Der Markenfilter lieferte NOINDEX,FOLLOW mit Canonical auf die Basiskategorie und ohne hreflang. Seite 2 lieferte INDEX,FOLLOW mit eigenem Canonical einschließlich page=2. Die Suche lieferte NOINDEX,FOLLOW und Canonical auf /search/ und hatte in der Stichprobe keine Meta-Description. Warenkorb, Gastmerkliste und Kasse führten NOINDEX,FOLLOW, der Kontozugang leitete auf den Login mit noindex,nofollow. Titel, Beschreibungen, Canonicals und JSON-LD je Aufruf sind in den Messdaten enthalten.

## Befunde und Handlungsbedarf

| Einstufung | Nachweis und nächster Schritt |
| --- | --- |
| Kritischer Funktionsfehler | In den acht bestätigten Kaufwegen, der geprüften Gasttrennung und dem Gutschein-Erfolgsfall keiner festgestellt. |
| Praxisrelevanter Performancebefund | Private Folgeseite 5,84 s TTFB, PDP 3,51 s, Warenkorb 3,74 s. Bei wiederkehrenden Kundenmeldungen genau diese Routen mit vorhandenen Betriebsdaten abgleichen. Die Startseite erreichte bei beiden frischen Gästen CLS 0,1642. |
| Geringfügige optische Beobachtung | Eine Karte im geprüften Katalog zeigte das Kamera-Platzhalterbild. Der Abruf ergab keinen passenden Bild-HTTP-Fehler. Bildbestand prüfen, falls für diesen Artikel ein Produktfoto vorgesehen ist. |
| Bekannte externe Einschränkung | Historischer GTM-Listenerfehler beim Zugriff auf items. Im aktuellen Consent-Szenario kein gleichlautender Stack beobachtet. Separat registrierte der Browser externe HTTP-422-Antworten und „paypal_plenty_sdk.Googlepay is not a function“. In zwei Navigationsfenstern tauchte derselbe externe Hintergrundpfad jeweils zweimal auf. Diese Meldungen erlauben keine Aussage zur Zahlungsabwicklung. |
| Fehlender Prüfnachweis | Produktiver Git-SHA, Backendversion, Bestellbestätigungs-Twig und exakte gespeicherte ShopBuilder-Codes sind öffentlich nicht sichtbar. Konto-Login/-Logout und vollständige Consent-/Cache-/Währungsmatrix blieben offen. Einzelne frühe Toast-Abfragen sind in der Kauftabelle ausgewiesen. |

## Visuelle Belege

Originale Browseraufnahmen in CSS-Viewportbreiten. Die Mobilansichten stammen aus Chrome-Emulation. Das öffentliche Bewertungs-iframe der Startseite ist zum Schutz der dort angezeigten Namen abgedeckt.

| Seite | Mobil | Desktop 1440 | Desktop 1920 | Desktop 2560 |
| --- | --- | --- | --- | --- |
| Startseite | [390 px](Startseite-390.jpg) | [1440 px](Startseite-1440.jpg) | [1920 px](Startseite-1920.jpg) | [2560 px](Startseite-2560.jpg) |
| Kategorie | [390 px](Kategorie-390.jpg) | [1440 px](Kategorie-1440.jpg) | [1920 px](Kategorie-1920.jpg) | [2560 px](Kategorie-2560.jpg) |
| PDP | [390 px](PDP-390.jpg) | [1440 px](PDP-1440.jpg) | [1920 px](PDP-1920.jpg) | [2560 px](PDP-2560.jpg) |
| Merkliste | [390 px](Merkliste-390.jpg) | [1440 px](Merkliste-1440.jpg) | [1920 px](Merkliste-1920.jpg) | [2560 px](Merkliste-2560.jpg) |
| Warenkorb | [390 px](Warenkorb-390.jpg) | [1440 px](Warenkorb-1440.jpg) | [1920 px](Warenkorb-1920.jpg) | [2560 px](Warenkorb-2560.jpg) |
| Kasse | [390 px](Kasse-390.jpg) | [1440 px](Kasse-1440.jpg) | [1920 px](Kasse-1920.jpg) | [2560 px](Kasse-2560.jpg) |

## Prüfumfang und Abschluss

Zwei nacheinander laufende Gastkontexte dienten dem A/B-Vergleich. Ein separater, ebenfalls serieller Kassenlauf diente den verdeckten Widgets und dem Abgleich der vollständig aktualisierten Beträge. Ein einleitender Lauf blieb vor dem Consent-Dialog stehen und endete ohne Testpositionen. Es lief höchstens ein Browser mit einem Worker. Die Testwerkzeuge hatten anfangs Timeouts an Cookie-Dialog, Quickview-Animation, Sprachmenü und Adressdialog. Nachweise aus korrigierten Bedienfolgen sind oben gesondert ausgewertet. IO bestätigte am Ende für A, B und die gesonderte Kassenprüfung jeweils null Positionen und null Merklisteneinträge. Alle gestarteten Prüfbrowser und Worker endeten. Alle aufgeführten Transaktionen betrafen eigene Gastdaten. Das Theme, die ShopBuilder-Inhalte, die produktiven Einstellungen und B2B wurden nicht bearbeitet. Es gab keine Bestellung, Zahlung, Conversion, Veröffentlichung oder Git-Schreiboperation.
