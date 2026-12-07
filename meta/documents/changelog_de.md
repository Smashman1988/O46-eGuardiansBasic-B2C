# Release Notes für GuardiansBasic

## Unveröffentlicht · B2C develop

- Der Checkout lädt Vue, das Ceres-Checkout-Bundle und die vorgesehenen Erweiterungen auch auf alternativen Kassenkategorien. Die Erkennung folgt der IO-Route, der verknüpften Kategorie oder ihrer Checkout-Body-Klasse.

- Der Checkout verwendet die jQuery-Instanz des nativen Ceres-Bundles weiter. Beim erneuten Binden eigener Bedienelemente erhält das Theme bereits registrierte Ceres- und Plugin-Listener. Das aktualisierte Seitenbundle wird als `main.min.js?v=5` ausgeliefert.

- Überschrift und Beschreibung im Newsletter-Popup brechen am verfügbaren Zeilenende um. Die Beschreibung nutzt dieselbe Breite wie die Buttons.

- Das Hauptstylesheet verwendet für die Auslieferung den Cache-Schlüssel `main.min.css?v=13`, damit der Shop die korrekten Popup-Stile lädt.

- Das Newsletter-Popup zeigt Newsletter und WhatsApp auf allen Bildschirmgrößen als zwei gleich hohe Buttons untereinander. Bei geringer Bildschirmhöhe lässt sich der Inhalt unter der Überschrift scrollen. Schließen bleibt oben rechts erreichbar.

- Das Newsletter-Popup kündigt in allen fünf Sprachen Gutscheine und Deals an. Der WhatsApp-Button weist auf die exklusiven Angebote im Kanal hin.

- Verzögert geladene Produktkarten behalten ihren Bildplatz. Beim Scrollen und Nachladen erscheinen vor dem Foto kein Defektsymbol und kein kurz eingeblendeter Artikelname mehr.

- Artikelbezeichnungen wie „Amazon Fire TV“ und Suchparameter wählen wieder das reguläre Seitenlayout und JavaScript-Bundle. Auf der Produktseite stehen dadurch beide Galeriepfeile und die Vergrößerung zur Verfügung. Die Sonderbehandlung gilt für die vorgesehenen Checkout-Routen.

- Kategorie und Suche merken sich beim Verlassen den sichtbaren Artikel und seinen Abstand zum oberen Bildschirmrand. Bei der Rückkehr bleiben nachgeladene Karten im Browser-Cache erhalten. Muss der Browser die Liste neu aufbauen, ergänzt sie nur die für den Ausschnitt benötigten Seiten. Ab Listenseite 2 löst die Verlaufsnavigation nach der Wiederherstellung einmalig einen reversiblen 1-Pixel-Scroll aus. Er dient als Schutzmaßnahme gegen das bekannte Weißbild auf iPhones. Dessen Ursache ist weiterhin offen.

- Die Produktseite übergibt das geladene Hauptbild direkt an MagicZoomPlus. WebKit mit AVIF-Decoder verwendet AVIF, andernfalls das JPG oder PNG. Beim Öffnen des Zooms lässt sich das Hauptbild wiederverwenden. Bei ausgefallenem Core bleibt der zusätzliche Originalabruf aus.

- Die Produktgalerie berücksichtigt die eingepasste Bildfläche und Pixeldichte auch im Smartphone-Hochformat. Sie verwendet ein bereits geladenes Full-Bild nach einer Drehung weiter. Große Produktkarten bieten Full bei mehr als 25 % Vergrößerung von Middle an, sofern das Original genügend Auflösung hat. Bei ausdrücklich aktiviertem Datensparen richtet sich die Full-Auswahl nach der CSS-Bildfläche. Meldet der Browser 3G oder langsamer oder eine geschätzte Bandbreite bis 2,5 Mbit/s, entscheiden Karten anhand der CSS-Bildfläche über Full. Karten und Hauptbild enthalten ein natives Originalbild für blockiertes oder inkompatibles JavaScript.

- Artikelkarten verwenden die Preview- und Middle-URLs aus der Listensuche. Bei einem Lade- oder Dekodierfehler des AVIF zeigt die Karte das JPG oder PNG derselben Bildstufe.

- Das B2C-Newsletter-Popup zeigt in allen fünf Sprachen die Anmeldung mit 7 % Rabatt und einen zweiten Button zum festen B2C-WhatsApp-Kanal. Der Kanal öffnet sich in einem neuen Tab.

- Produktkarten wählen Preview oder Middle anhand der eingepassten Bildfläche und der Pixeldichte. Die Produktseite verwendet auf großen Bildflächen die vorhandene Full-Quelle bereits für das Hauptbild. MagicZoomPlus nutzt sie beim Öffnen erneut aus dem Browsercache.

- Artikelgalerie und Livesuche bevorzugen AVIF. Die Produktseite lädt die gewählte Quelle mit passendem Preload, die Galerievorschau und die Livesuche verwenden SecondPreview. Beim Zoomen wird nur das gewählte Großbild benötigt. Bei fehlendem AVIF zeigt der Shop das bisherige Bildformat.

- ShopBuilder-Kategorien verwenden ausschließlich die reguläre Artikelsuche mit zwölf Treffern pro Seite. Eine volle Seite bietet die nächste Seite an, eine kürzere beendet die Liste. Die geschätzte Gesamtzahl kann einen überzähligen letzten Link ergeben.

- Produktlisten bereiten den Herstellerlogo-Pfad einmal für alle Karten vor. Eine Tagliste mit 50 passenden Logos benötigt dadurch eine statt 50 Pfadauflösungen. Bild-URLs, Preload-Links und Ladeverhalten bleiben gleich.

- Der Preisfilter übernimmt wieder Mindestpreis, Höchstpreis und Preisbereiche, auch zusammen mit weiteren Filtern. Die Oberfläche erkennt das von IO gelieferte Preisintervall.

- Auf Mobilgeräten nutzt der PayPal-Button im markierten Warenkorbraster die volle Spaltenbreite. Der zusätzliche rechte Rand entfällt, sodass der Warenkorb seitlich nicht mehr überläuft.
- Im Warenkorbraster mit `o46-basket-layout` nutzen Artikel und Bestellübersicht jeweils bis zu 750 px mit 16 px Abstand in der Mitte. Der Reservierungshinweis beginnt an der linken Artikelkante. Schmalere Express-Buttons stehen mittig in der Bestellübersicht. Mobil stehen die Spalten untereinander.
- Ein gemeinsames Code-Widget zeigt ein bis vier aktive LiveShopping-Angebote im Warenkorb. Unvollständige Reihen sind zentriert und behalten die reguläre Kartenbreite. Die Produktbilder laden beim Scrollen. Der bestehende Startseiten-Include verwendet weiterhin die IDs 1 bis 6.

- Die Merkliste zeigt nach dem erfolgreichen Hinzufügen zum Warenkorb dieselbe Bestätigung wie Kategorie und Artikelseite.

- Die Merkliste zeigt kompakte, zentrierte Karten mit Variantenmerkmalen, Stückpreis und Kaufaktionen. „In den Warenkorb“ fügt die Mindestbestellmenge der gemerkten Variante direkt hinzu. Die Merkliste bleibt geöffnet. Die Mengenwahl auf der Merkliste entfällt. Eine höhere vergleichbare UVP und die prozentuale Ersparnis erscheinen direkt beim Preis. Die leere Liste führt zurück zum Shop.

- In Warenkorbrastern ohne `o46-basket-layout` nutzt die Bestellübersicht mit Amazon Express bis zu 600 px Breite. „Zur Kasse“, Amazon und PayPal schließen dort links und rechts bündig ab.

- Der Merklistenlink im Header verwendet auf Desktop und Mobil ein dauerhaft gefülltes rotes Herz. In der Kasse sind Zahlungsartenlogos auf 40 px Höhe begrenzt und behalten ihr Seitenverhältnis.

- Im Warenkorb und an der Kasse öffnet „Gutscheincode einlösen“ das native Eingabefeld. In breiten Spalten stehen Überschrift, Eingabefeld und Button in einer Zeile. In schmalen Spalten erscheint das Feld darunter. Ein aktiver Gutschein öffnet das Feld automatisch.

- Das Gutscheinfeld berücksichtigt die Länge der übersetzten Platzhalter. In besonders schmalen Spalten kann der Einlösen-Button unter das Feld wechseln, damit der Eingabehinweis lesbar bleibt.

- Warenkorb und Kasse verwenden den bestätigten Warenwert, Gutschein und Versandpreis für die Versandkostenanzeige. Die UVP je Position und die Gesamtersparnis folgen den bestätigten Variantenpreisen ohne zusätzliche Sitzungsabfrage.

- idealo verwendet wieder die ursprüngliche Parameterfolge und Zeichenkodierung von main. Adtraction gibt Bestell- und URL-Referrer wieder in der ursprünglichen Reihenfolge und Anzahl aus, auch bei übereinstimmenden Referrern.

- Meldet IO eine bestätigte Gastlöschung beim nächsten regulären Abruf erneut als vorhanden, gleicht der Browser diese Variante nochmals ab. Jede bestätigte Korrektur erneuert die Vormerkung. Nach 30 Sekunden ohne erneuten Widerspruch gibt eine leere Rückmeldung die Vormerkung frei. Ein bewusstes erneutes Hinzufügen gilt sofort.

- Entfernt ein Gast mehrere Größen, verwirft eine parallel geöffnete Merkliste eine ältere IO-Antwort, sobald IO die Gastlöschung nachträglich bestätigt. Dadurch bleiben die entfernten Größen auch aus der lokalen Sicherung gelöscht.

- Ein Klick auf das rote Herz entfernt die ausgewählte Variante direkt. Ohne ausgewählte Größe entfernt das Herz alle gemerkten Varianten dieses Artikels. Die Merkliste zeigt den von IO bestätigten Stand.

- Wer nach dem Abmelden eine Kontovariante entfernt, erneut merkt und nochmals entfernt, findet sie beim nächsten Login im selben Konto weiterhin gelöscht. Beim erneuten Merken bleibt die Gastkopie vor der automatischen Übernahme in ein anderes Konto geschützt. Solange die Löschung für dieses Konto vorgemerkt bleibt, benötigt ihr Abgleich in der Gastsitzung kein weiteres Signal an andere Tabs.

- Wird eine im Kundenkonto gemerkte Variante nach dem Abmelden entfernt, berücksichtigt der Shop die vorgemerkte Löschung auch bei späteren IO-Antworten im Gastbrowser. Erscheint die Variante dort erneut, entfernt der Shop die Gastkopie. Die Änderung im Kundenkonto erfolgt bei der nächsten Anmeldung mit demselben Konto.

- Kartenherz, Artikelseite, Schnellansicht und Merkliste bestätigen eine Änderung erst, wenn der zentrale IO-Abgleich den gewünschten Zustand zeigt. Fehlt ein gerade bestätigter Gastartikel nach einem Seitenwechsel, stellt der Shop die betroffene Variante gezielt wieder her und aktualisiert die geöffneten Merklisten.

- Bekannte Einschränkung bei mehreren Geräten. Wird dieselbe Variante auf einem zweiten Gerät entfernt und erneut gemerkt, kann eine ältere Gastlöschung beim nächsten Login den neuen Kontoeintrag entfernen.

- Beim Anmelden übernimmt IO neu gemerkte Gastartikel auch dann, wenn der Merklistendienst vor der Anmeldung bereits aktiv war.

- Bestätigte Merklistenlöschungen bleiben nach dem Abmelden und einem Browserneustart erhalten. Entfernt ein Gast eine zuvor im Konto gemerkte Variante, wird diese Änderung bei der nächsten Anmeldung mit demselben Konto übernommen. Das gilt auch bei bestätigtem Ausverkauf.

- Nach einem Sitzungswechsel während eines Merklistenklicks gleicht der Shop die abgeschlossene Änderung mit der aktuellen Sitzung ab. Die Warenkorbmeldung bleibt nach der letzten bestätigten Aktion drei Sekunden sichtbar. Alte HTML-Kopien der Meldung werden für alle fünf Shopsprachen aus dem Browserspeicher entfernt. Eine sofortige An- oder Abmeldung wartet auf die laufende Merklistenänderung und den zugehörigen Sitzungsabgleich. Weitere geöffnete Tabs übernehmen wiederhergestellte Gastfavoriten.

- Nach der Abmeldung zeigt derselbe Browser auch die zuletzt im Kundenkonto gemerkten Varianten. Beim Anmelden übernimmt IO ausschließlich neue Gastfavoriten. Persönliche Varianten bleiben ihrem Kundenkonto zugeordnet.

- Der Merklisten-Picker zeigt verständliche Attribute und unterschiedliche Packungsgrößen in sortierter Auswahl. Persönliche Herzfarben entstehen im Browser. Persönliche Merklisten bleiben beim Abmelden im jeweiligen Kundenkonto. Echte Gastfavoriten überstehen mit verfügbarem LocalStorage einen Sitzungsablauf und werden beim erfolgreichen Login mit dem aktuellen Konto zusammengeführt.

- Produktkarten, Größenauswahl und Merklisten-Picker verwenden dieselben kaufbaren Varianten mit positivem Nettobestand. IO prüft die Variante beim Speichern erneut. Beim Öffnen der Merkliste entfernt IO bestätigt ausverkaufte oder fehlende Varianten aus der eigenen Liste. Bei unklarem Bestand bleibt ein gespeicherter Eintrag erhalten.

- Die Prüfung der Varianten-IDs und der Attributwerte für die Merkliste verwendet die von PlentyONE freigegebene PHP-Funktionalität.

- Produktkarten, Artikeldetailseite und Schnellansicht teilen ein Merklistenherz. Die gespeicherte Variante lässt sich direkt entfernen. Bei mehreren möglichen Varianten zeigt die Größenauswahl die konkreten Optionen. Gäste und Kunden sehen bestätigte Änderungen auch auf der Merklistenseite und in anderen Tabs.

- Auf schmalen Displays bleibt z. B. 179,88 € in einer Zeile. Bei längeren Beträgen kann die Währung weiterhin unter dem Betrag stehen.
- Warenkorbsymbol, Mengenanzeige und Abstände zu Konto und Merkliste orientieren sich wieder am ursprünglichen Header. Bei schmalen Displays bleibt die Logobreite erhalten. Lange Währungskürzel können unter dem Betrag stehen.
- Auf der Produktseite funktioniert der Merkliste-Fallback auch bei fehlender ID-Liste unter striktem Twig.

- Canonical und Sprachverweise stehen wieder im HTML-Head. Sechs historische CSS- und JS-Dateien sind für bereits gecachte Seiten unter den ursprünglichen Pfaden verfügbar.

- Die italienische und spanische Hauptsuche verwendet auch bei direkter Initialisierung zwölf Artikel je Seite.

- Menge und Summe im Header erscheinen erst mit dem bestätigten Warenkorbstand. Bei langsamer Sitzung entfällt die zwischenzeitliche Nullanzeige.

- Cachebare Header verwenden ein neutrales Warenkorbsymbol bis zur Aktualisierung in der Gast- oder Kundensitzung. Navigation, leere Warenkorbvorschau, Empfehlungen und IT-/ES-Suchvorschläge vermeiden wiederholte Datenzugriffe.

- Der Header verwendet auf cachebaren Seiten die Warenkorbmenge aus IO. Die Markenübersicht liest je Kachel die Markendetails einmal und liefert weniger HTML aus.

- Die Variantenauswahl verwendet einen Index je Artikeldatensatz. Infinite Scroll registriert beim Nachladen nur die Bilder der neu hinzugefügten Karten. Verspätete Variantenantworten können die aktuelle Auswahl und deren Kaufbutton nicht mehr überschreiben.

- Produktlisten halten für Größenanzeigen nur die erste benötigte Attributgruppe im Speicher. Die Schnellansicht überspringt die Warenkorb-, Merklisten- und Canonical-Abfragen der vollständigen Produktseite.
- Auf der Newsletter-Anmeldeseite erhalten die Textwidgets ihren Standard-Innenabstand bereits vor dem Laden des Hauptstylesheets.

- Produktdetailseite und Schnellansicht ermitteln verfügbare Größen und Farben in einem Durchlauf über die Varianten. Die Attributbild-Vorschau lädt gemeinsam verwendete Bilder je Aufruf einmal. Der Sprachwechsel verwendet vorhandene Übersetzungsdetails der aktuellen Kategorie.
- Die Warenkorbvorschau verwendet denselben Währungsdatensatz für alle Positionen und Summen.

- Der Seitenkopf löst den Pluginpfad für Schriften, Icons und Stylesheets einmal auf. Der Build entfernt doppelte Deklarationen aus dem Critical CSS jeder Seitenart. Historische Asset-Kopien und ungenutzte Theme-Dateien wurden entfernt.

- Die Größen- und Farbauswahl liest die Verkaufbarkeitsdaten mehrerer Varianten gemeinsam. Bei fehlenden oder mehrdeutigen Datensätzen verwendet sie die IO-Einzelprüfung.
- Login und Newsletter-Anmeldung laden das Facettenmodul, sobald ein Filterwidget vorhanden ist. Der frühere Fußball-Berater wurde aus dem Theme entfernt.

- Idealo überträgt Sonderzeichen in Positionsdaten korrekt und fragt identische Varianten je Bestellung einmal ab. Treffen derselbe Adtraction-Partner im Bestell- und URL-Referrer zusammen, lädt sein Skript einmal. Salenti erhält die bisherigen Adressfelder auch bei Anführungszeichen und Zeilenumbrüchen korrekt.

- Startseite und Warenkorb verwenden ihre responsiven Spaltenbreiten bereits vor dem Laden des Hauptstylesheets.
- Die Suchseite zeigt eine lokalisierte Hauptüberschrift mit Trefferzahl. Persönliche Systemseiten erhalten NOINDEX und behalten strengere bestehende Robots-Regeln.
- Produktdaten für Suchmaschinen verwenden vorhandene Variantenmaße mit Einheit und ein belegtes Preisablaufdatum, sofern verfügbar.
- Die Cookie-Informationen beschreiben die siebentägige Ausblendung des Newsletter-Popups. Die Warenkorbausgabe für den dataLayer liest die Positionen einmal.

- Das Newsletter-Popup verwendet den Checkout-Kontext und die Seitenkonfiguration für seine Ausschlüsse.
- Direkte Variantenlinks, etwa nach einem Sprachwechsel, zeigen Größe und Farbe der verlinkten Variante an. Der Kaufbutton verwendet die aktuelle Sprache auch für Screenreader.
- Auch bei bereits gerenderten ShopBuilder-Artikellisten verwenden Canonical, Robots und Seitentitel die tatsächlich angezeigte Seite. Leere Folgeseiten bleiben auf NOINDEX.

- Der Sprachdialog nutzt die übersetzte Kategorie, Variante oder konfigurierte IO-Systemroute auch auf NOINDEX-Seiten. Fehlende Sprachziele werden im Dialog als nicht verfügbar angezeigt.

- Der Kontoschalter verwendet in allen fünf Sprachen die übersetzte Beschriftung auch für Screenreader.
- Das Merken eines Artikels mit nur einer Variante verwendet auch ohne Größenauswahl dessen aktive Varianten-ID.
- Die Sprachauswahl bleibt nach dem Ceres-Mount im Dialog verfügbar. Kategorieseiten prüfen fremdsprachige Ziele anhand der zur Zielsprache geladenen Kategorie.
- Das Newsletter-Popup erscheint nach dem Scrollen oben rechts und verlinkt die lokale Anmeldung mit 7 % Rabatt. Der Sprachdialog zeigt die fünf Shopsprachen direkt im Theme an und hält die Navigation auf dem aktuellen Shophost.
- Produktbewertungen erscheinen einmal auf der Detailseite. Startseiten- und Aktionskarten verwenden die gewählte Währung und die lokalisierten Kartenbeschriftungen für die gesamte Liste. Der Footer verwendet denselben Pluginpfad für Zahlungs- und Versandlogos.
- Das Outlet46-Logo nutzt den Platz im kompakten Header besser und erreicht auf großen Bildschirmen 247 px Breite.
- Home & Living ersetzt Letzte Größe in den fünf Sprachmenüs. IT und ES durchsuchen den englischen Textindex mit lokalisierten Produktdaten. DE, EN und FR verwenden weiterhin IO.
- Galerie und Kaufbereich teilen sich ab 768 px eine Zeile. Einzelvarianten zeigen den Hinweis auf knappen Bestand nur bei bekannter Stückzahl. Auf kleinen Geräten nutzen Auswahl und Kaufbutton die volle Breite. Das Markenverzeichnis verlinkt belegte Buchstaben und die erste Zahlengruppe und benötigt keine Artikel- oder Facettenabfrage.
- Gefilterte, sortierte und mehrdeutige Folgeseiten liefern bereinigte Canonicals. Produkt- und Quickview-Links übernehmen die gewählte Währung einmalig. Frühe Menü-, Filter- und Warenkorbgeometrie sowie zwei ältere Twig-Vorlagen wurden korrigiert.
- Über die B2B-Commits bis einschließlich `1f154b9` abgeglichen. Produktkarten, Bildpriorität, Navigation, Suche, Filter, Galerie, Merklisten-, Konto- und Warenkorbdialoge verwenden die gemeinsamen Korrekturen.
- Paginierte Hauptlisten fragen zwölf Artikel ab. Teaser behalten ihre konfigurierte Anzahl. Sprachverweise auf Folgeseiten setzen einen belegten Zielbestand voraus.
- Bestätigte Mengenänderungen aktualisieren Summen und UVP-Anzeige. B2C zeigt die DE-Versandfreigrenze bei 54 € an. Die vorhandene Einzelkauf- und Bruttodarstellung bleibt maßgeblich.
- Reproduzierbare CSS-/JS-Lieferdateien mit inhaltsabhängigen Asset-Versionen und SHA-256-Prüfung.

## v1.0.7 (2026-10-30)

### Geändert

- Feste Pluginset-Ressourcenbasen in B2C-Twig-Templates durch `plugin_path()` für GuardiansBasic, Ceres und AmazonPayCheckout ersetzt; Dateinamen, Ladereihenfolge und Ressourcenattribute bleiben erhalten.
- Herstellerlogo-Ersetzungsziele dynamisch aufgelöst; vorhandene Fallbacks und Platzhalter bleiben erhalten.
- Manifest-Icons relativ zur dynamisch eingebundenen Manifest-URL aufgelöst, ohne Twig im JSON.

## v0.0.1 (2017-08-02)

### Hinzugefügt

- Initiale Plugin-Dateien.
- Funktionalität zum Überschreiben von CSS, Templates und Partials durch Aktivierung der Templates in der Plugin-Config.
