# B2C-Merkliste

## Ergebnis

Die Bestandsaufnahme stammt aus der B2C-Vorschau auf Testpluginset 428. Das neue Layout wurde lokal mit Twig, Ceres/Vue und Chrome geprüft. Auf 428 war während dieser Prüfung die bisherige Merkliste aktiv.

## Bildschirmvergleiche

| Browserbreite | Bisherige Merkliste auf 428 | Neue Merkliste lokal |
| --- | --- | --- |
| 1920 px | [Desktop vorher](428-vorher-1920.jpg) | [Desktop nachher](nachher-mehrere-1920.png) |
| 1440 px | [Desktop vorher](428-vorher-1440.jpg) | [Desktop nachher](nachher-mehrere-1440.png) |
| 768 px | [Tablet vorher](428-vorher-768.jpg) | [Tablet nachher](nachher-mehrere-768.png) |
| 390 px | [Mobil vorher](428-vorher-390.jpg) | [Mobil nachher](nachher-mehrere-390.png) |
| 360 px | [Mobil vorher](428-vorher-360.jpg) | [Mobil nachher](nachher-mehrere-360.png) |
| 320 px | [Mobil vorher](428-vorher-320.jpg) | [Mobil nachher](nachher-mehrere-320.png) |

| Lokaler Vergleich mit gleicher Artikelzahl | Desktop | Mobil |
| --- | --- | --- |
| Ein Artikel mit Größe, Farbe und UVP | [Vorher](vorher-einzeln-1440.png) · [Nachher](nachher-einzeln-1440.png) | [Vorher](vorher-einzeln-390.png) · [Nachher](nachher-einzeln-390.png) |
| Leere Liste mit Rückweg zum Shop | [Vorher](vorher-leer-1440.png) · [Nachher](nachher-leer-1440.png) | [Vorher](vorher-leer-390.png) · [Nachher](nachher-leer-390.png) |

Die lokalen Bilder zeigen das auf 428 gefundene ShopBuilder-Markup mit den Produktbildern und Namen der vier gemerkten Varianten. Die Jacke steht als Beispiel für Größe und Farbe an erster Stelle. Der Testdatensatz verwendet für sie die im Warenkorb nachvollzogene UVP von 59,95 € je Stück. Für die drei übrigen Zeilen wurde der Fall ohne UVP dargestellt. Die kleinen Ansichten sind Chrome-Emulationen.

## Preise und Bedienung

IO ruft für die Merkliste die gemerkten Varianten zusammen über die Artikelsuche für Warenkorbpositionen ab. Deren Preiserweiterung liefert bereits den Verkaufspreis, einen etwaigen Angebotspreis und die UVP. Die Karte verwendet dieselbe Angebotspriorität wie Ceres und bevorzugt den fertig formatierten IO-Stückpreis. Für den Vergleich müssen die Stückpreise endlich, positiv und in Währung und Netto-/Bruttobasis gleich sein. Die UVP muss über dem Verkaufspreis liegen. Die Merkliste zeigt den Stückpreis. Der Kaufbutton übernimmt die Mindestbestellmenge der gemerkten Variante und legt sie direkt in den Warenkorb. Fehlt die Mindestmenge, gilt das Bestellintervall, sonst ein Stück. Die Merkliste bleibt geöffnet. Grundpreis, Inhalt und Steuer-/Versandhinweis behalten ihre eigene Bedeutung.

Der frühere Warenkorbtest auf 428 prüfte den Ausgangsstand mit Mengenwahl und begann mit leerem Warenkorb. Bei der gemerkten Variante 1454662 in XS und Olivgrün/Rosa wechselte der angezeigte Betrag bei Menge zwei von 14,99 € auf 29,98 €. Der Warenkorb bestätigte Größe, Farbe, Menge zwei, 29,98 € und eine durchgestrichene Positions-UVP von 119,90 €. Nach Entfernen der Testposition bestätigte der Shop den leeren Warenkorb. Nach erneutem Öffnen enthielt die Merkliste alle vier ursprünglichen Varianten. In DE, EN, FR, IT und ES wurden auf 428 jeweils vier Einträge und zwei Überschriften festgestellt.

## Technische Prüfungen

- Der lokale Ceres-Test prüft die Warenkorbmeldung der Merkliste in beiden Startreihenfolgen. Während einer ausstehenden Anfrage und nach einer Ablehnung (HTTP 400) bleibt sie aus. Nach jeder Bestätigung (HTTP 201) erscheint die Meldung aus derselben Vorlage wie auf der Artikelseite. Das gilt auch beim erneuten Hinzufügen.

- Die lokale Layoutmessung umfasste DE bei 320, 360, 390, 768, 1440 und 1920 px sowie EN, FR, IT und ES bei 320, 390, 768 und 1440 px. Bild, Produktinformationen, Preis und Bedienbereich überlappten sich in keiner geprüften Karte. Es gab keinen horizontalen Seitenüberlauf. Jede geprüfte Karte hatte genau zwei Aktionsbuttons, Herz und Kaufbutton. Beide waren mindestens 44 px hoch. Ein Mengenfeld sowie Plus- und Minusbuttons waren auch im DOM nicht vorhanden. Die Produktbilder verwendeten `object-fit: contain`.
- Der lokale Ceres-Browsertest prüfte den nativen Kaufbutton bei nur einem verfügbaren Stück. Ein Klick erzeugte genau einen Warenkorb-POST für Variante 101 mit Menge 1. Bei Sonderpreis 4 und UVP 20 zeigte die Karte 80 % Ersparnis. Für Variante 102 mit Mindestmenge 2 und Bestellintervall 1 enthielt der POST Menge 2. Ohne hinterlegte Mindestmenge und mit Intervall 0,5 enthielt er Menge 0,5. Die URL blieb bei allen drei Käufen gleich. Bei einer erforderlichen Bestelleigenschaft war der Kaufbutton deaktiviert. Fehlende, gleich hohe, preislich ungültige, abweichend besteuerte und anderswährende UVPs wurden ausgeblendet. CHF-Fertigformatierung, direktes Entfernen, verweigerte Löschung mit Wiederholung, nachträglich hinzukommende Varianten und beide Startreihenfolgen bestanden.
- Die lokalen Bestandsprüfungen für Gast-Persistenz, Browserneustart, Login/Logout, zwei Konten, zwei Tabs, Sitzungswechsel und Bereinigung unverkäuflicher Varianten bestanden. Die IO-Migrationsprüfung lief gegen den lokalen IO-Referenzcode.
- Der Cachetest bestand für 15 Kombinationen aus Kartenzahl und gespeicherten IDs. Jede kalte öffentliche Seite hatte eine zentrale Sitzungsabfrage und keine gesonderte Merklistenabfrage. In der Liste verursachte eine bestätigte Entfernung keinen weiteren Dokumentabruf. Eine bislang unbekannte, neu hinzugekommene Variante löste weiterhin genau einen Listenabruf aus.
- Die Preisregression bestand für Quell- und Min-Bundle, die Warenkorbmeldung in 15 Szenarien. Twig 2 und Twig 3 kompilierten je 162 Templates. Beide renderten die vier Fälle mit und ohne konfigurierte H1 auf der Merklisten- und einer anderen Kategorieseite korrekt. Der Asset-Abgleich und die Prüfung auf fehlerhafte Leerzeichen mit Git bestanden.
- Im ersten erweiterten Browsertest fehlten dem Testaufbau der Ceres-Zahlenfilter und vollständige Mengenparameter. Bei der anschließenden Warenkorbprüfung wartete der Test auf einen Pfad mit abschließendem Schrägstrich. Nach Abgleich mit der tatsächlichen Anfrage bestanden die Läufe. Ein lokaler Twig-2-Probelauf benötigte benannte Testfunktionen für die PHP-8.4-Umgebung.

## Dateien, Ladeverhalten und ShopBuilder

| Datei | Änderung |
| --- | --- |
| `resources/views/WishList/Components/WishList.twig` | Karten und Leerzustand im vorhandenen Ceres-Template. Varianten-ID, Mengengrenzen, Verkaufsprüfung, Kaufaktion und Entfernen bleiben an ihre bisherigen Komponenten gebunden. |
| `resources/views/ResultFields/BasketItem.fields.json` | Die von der Merkliste genutzte IO-Suche fordert Mindestmenge, Bestellintervall, Höchstmenge, Artikeltyp und aktive Untervarianten an. |
| `resources/views/WishList/Components/Style.twig` | Responsive Gestaltung der Merkliste einschließlich Tastaturfokus. |
| `resources/js/core.js` | Verbindet auf der Merkliste das Ceres-Ereignis `afterBasketItemAdded` mit der vorhandenen Warenkorbmeldung. |
| `resources/views/PageDesign/PageDesign.twig` | Bindet die Styles nur für die Merklistenseite ein und ergänzt den dort vorhandenen Übersetzungsblock für IT und ES. |
| `resources/views/Category/Content/CategoryContent.twig` | Verwendet auf der Merklistenseite die vorhandene ShopBuilder-H1. Fehlt sie, gibt das Theme die Kategorieüberschrift aus. |
| `resources/lang/it/Template.properties`, `resources/lang/es/Template.properties` | Lokalisierte Ersatztexte für fehlende Ceres-Schlüssel. Auf 428 war in beiden Sprachen der interne Schlüssel für das Fußnotenzeichen sichtbar. |
| `tests/wishlist_ceres.cjs` | Zusätzliche gezielte Prüfungen für Variantenpreis, UVP, Direktkauf mit Variantenmindestmenge, Bestellintervall und Pflichtangaben. |
| `meta/documents/changelog_de.md`, `meta/documents/changelog_en.md` | Release Notes. |
| `docs/merkliste/` | Prüfbericht und Bildschirmaufnahmen. |

Das neue CSS wird mit der Merklistenseite als HTML ausgeliefert. Der Style-Block umfasst 4055 Byte, separat mit gzip gemessen 1315 Byte. Es entstehen keine zusätzlichen Asset- oder Preisabfragen. Die zusätzlichen Variantenfelder kommen mit der bestehenden IO-Antwort. Die bestehenden Min-Dateien und Asset-Versionen passen weiterhin zu ihren Prüfsummen.

Der gespeicherte ShopBuilder-Inhalt kann weiterverwendet werden. Die sichtbare Artikel-ID kam aus einer Darstellungsoption des nativen Listenwidgets. Die neue Zeilenvorlage gibt sie nicht aus. Die interne Varianten-ID bleibt für Merken, Entfernen und Kaufen verfügbar.

Der spanische Kaufbutton zeigte auf 428 „tener problemas“. Die Korrektur für `Ceres::Template.singleItemAddToBasket` übernimmt der Shopbetreiber in Plenty. Die Merkliste bezieht die Beschriftung weiterhin aus dieser Übersetzung.
