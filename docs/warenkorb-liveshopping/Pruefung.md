# B2C-Warenkorb und LiveShopping

## Mobiler PayPal-Außenabstand mit Checkout-CSS v12

Auf Testpluginset 428 setzte die eingebettete Widget-Regel `.paypalSmartButtons div` beide seitlichen Außenabstände auf 10 px. Checkout-CSS v11 setzte nur den linken Außenabstand zurück. Der äußere Button nutzte bereits die gesamte Spalte. Rechts ragten deshalb 5 px über den mobilen Seitenrand hinaus.

V12 setzt im gestapelten Raster ausschließlich den rechten Außenabstand von `.o46-basket-layout .paypalSmartButtons > .paypal-buttons` auf null. Die Regel endet am bestehenden Umschaltpunkt für die zweispaltige Darstellung.

| Bildschirmbreite | Seitenüberlauf v11 auf 428 | Seitenüberlauf v12 lokal | Sichtbare PayPal-Breite v12 lokal |
| ---: | ---: | ---: | ---: |
| 320 px | 5 px | 0 px | 295 px |
| 360 px | 5 px | 0 px | 335 px |
| 390 px | 5 px | 0 px | 365 px |
| 430 px | 5 px | 0 px | 405 px |
| 768 px | 0 px | 0 px | 353,5 px |
| 1920 px | 0 px | 0 px | 750 px |

Der lokale Chrome-Vergleich verwendete das erfasste ShopBuilder-Markup, die auf 428 gelesene Randregel und statische Express-Flächen. Mit dem gebauten v11 reproduzierte er den nativen Überlauf in allen sechs Größen. Mit dem gebauten v12 waren Seite und Raster in allen sechs Größen frei von horizontalem Überlauf. Die PayPal-Fläche deckte jeweils die volle Spalte ab. Bei 768 und 1920 px waren die Warenkorbbilder von v11 und v12 pixelgleich. Bei 1920 px betrug der Mittelabstand 16 px und die goldene Amazon-Fläche hatte beidseits 75 px Freiraum. Der Kontrollfall ohne Rastermarkierung behielt seinen rechten Widget-Rand. Eine native Messung von v12 steht aus.

## Native Nachprüfung von Checkout-CSS v11 auf Testpluginset 428

Der geöffnete B2C-Warenkorb in Chrome lud `/plugin/428/guardiansbasic/css/checkout.min.css?v=11`. Die berechneten Abstände entsprachen der v11-Regel. Gemessen wurden die Kanten der Artikelspalte und der Bestellübersicht sowie die sichtbare goldene Fläche im geladenen Amazon-Button. Die vier Aufnahmen zeigen die tatsächlichen Express-Buttons.

| Bildschirmbreite | Breite je Spalte | Abstand in der Mitte | Außenabstand je Seite | Goldene Amazon-Fläche | Freiraum je Seite am Amazon-Button | Seitenüberlauf | Aufnahme auf 428 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1440 px | 689,3 px | 16 px | 15 px | 600 px | 44,7 px | 0 px | [Desktop](428-v11-1440.jpg) |
| 1920 px | 750 px | 16 px | 194,3 px | 600 px | 75 px | 0 px | [Desktop](428-v11-1920.jpg) |
| 2560 px | 750 px | 16 px | 514,3 px | 600 px | 75 px | 0 px | [Desktop](428-v11-2560.jpg) |
| 390 px, mobile Chrome-Ansicht | 364,7 px | gestapelt | 5 px | 364,7 px | 0 px | **5 px** | [Mobil](428-v11-390.jpg) |

In allen vier Ansichten begann der Reservierungshinweis an der linken Kante des ersten Artikelbilds. Versandkostenfrei-Anzeige, Lieferlandfeld, Summen, Ersparnis, Gutschein, Kassenbutton und PayPal nutzten die gesamte rechte Spaltenbreite. Die sichtbaren Farbflächen von Amazon und PayPal wurden zusätzlich in den Aufnahmen geprüft.

**Befund bei v11.** Das äußere PayPal-Button-Element hatte bei voller Spaltenbreite einen berechneten rechten Rand von 10 px. Dieser ragte über die 5 px Außenabstand hinaus. Dokument und Warenkorbraster hatten bei 390 px Bildschirmbreite jeweils 375 px sichtbare und 380 px scrollbare Breite. Auf allen drei Desktopbreiten lag dieser Rand innerhalb des Seitenbereichs. Die Prüfung erfolgte ohne Eingriff ins Theme oder in die Zahlungsabläufe.

## Lokaler Vorvergleich mit Checkout-CSS v11

Die Vorher-Bilder stammen aus dem geöffneten Warenkorb auf Testpluginset 428. Der Browser lud dort `checkout.min.css?v=10`. Auf allen vier Desktopbreiten maß sowohl die Artikelspalte als auch die Bestellübersicht 600 CSS-Pixel. Der graue Hinweis war ein eigenes Code-Widget unmittelbar vor dem markierten Raster. Sein Text begann auf jeder Breite bei x = 10 px.

Mit v11 wächst das Raster bis auf 1516 px. Zwei Inhaltsflächen von je 750 px und ein 16-px-Abstand nutzen bei 1920 und 2560 px insgesamt 300 px mehr als bisher. Die Mitte des Abstands liegt in der Mitte des verfügbaren Seiteninhalts. Der graue Hintergrund behält seine Breite und sein Text beginnt an derselben Kante wie die Artikelliste. Bei 390 px stehen die Spalten untereinander.

| Bildschirmbreite | Spalte vorher auf 428 | Spalte nachher lokal | Sichtbare Amazon-Fläche¹ | Freiraum je Seite am Amazon-Button | Vorher auf 428 | Nachher lokal |
| ---: | ---: | ---: | ---: | ---: | --- | --- |
| 1280 px | 600 px | 609,3 px | 600 px | 4,7 px | [Bild](428-v10-1280.jpg) | [Bild](Lokal-v11-1280.png) |
| 1440 px | 600 px | 689,3 px | 600 px | 44,7 px | [Bild](428-v10-1440.jpg) | [Bild](Lokal-v11-1440.png) |
| 1920 px | 600 px | 750 px | 600 px | 75 px | [Bild](428-v10-1920.jpg) | [Bild](Lokal-v11-1920.png) |
| 2560 px | 600 px | 750 px | 600 px | 75 px | [Bild](428-v10-2560.jpg) | [Bild](Lokal-v11-2560.png) |
| 820 px, Tablet | 379,3 px | 379,3 px | 379,3 px | 0 px | [Bild](428-v10-820.jpg) | [Bild](Lokal-v11-820.png) |
| 390 px, Mobil | 364,7 px | 364,7 px | 364,7 px | 0 px | [Bild](428-v10-390.jpg) | [Bild](Lokal-v11-390.png) |

¹ Auf 428 wurde die goldene Fläche im gerenderten Amazon-Button gemessen. Das SDK positioniert sie links im äußeren Button und begrenzt sie auf 600 px. Die Nachher-Bilder verwenden das Warenkorb-Markup, das Produktbild, die verfügbare Seitenbreite und die aufgenommenen Express-Flächen aus der Vorschau. Lokal lädt Chrome das gebaute v11. Für PayPal wurde bei vergrößerter Spalte nur der einfarbige Bereich beidseits der Beschriftung erweitert. In diesem Vergleich lief kein Zahlungs-SDK.

In allen sechs Nachher-Bildern decken Versandhinweis, Lieferlandfeld, Summen, Ersparnis, Gutscheinfeld, Kassenbutton und PayPal-Darstellung die rechte Inhaltsbreite ab. Die Pixelmessung der goldenen Fläche ergab bei allen sechs Breiten weniger als einen CSS-Pixel Abweichung zwischen ihrer Mitte und der Spaltenmitte. Die Außenabstände waren symmetrisch und das Raster hatte 0 px horizontalen Überlauf. Der Layouttest prüfte zusätzlich die Breiten 700, 768 und 1246 px, einen schmaleren PayPal-Button, das benachbarte Angebotsraster und einen Warenkorb ohne Markierung. Asset-Abgleich und `git diff --check` bestanden.

## Korrektur der Spaltenbreite mit Checkout-CSS v10

Auf breiten Bildschirmen nutzte v9 die gesamte verfügbare Breite. Der sichtbare Amazon-Express-Button endete bei 600 CSS-Pixeln. v10 begrenzt die beiden Widget-Inhalte auf jeweils 600 px. Links endet der Inhalt 8 px vor der Seitenmitte, rechts beginnt er 8 px dahinter. In der gestapelten Ansicht stehen beide Inhalte zentriert.

| Breite im lokalen Chrome | Linker Inhalt | Rechter Inhalt | Sichtbare Kanten von „zur Kasse“, Amazon und PayPal |
| --- | --- | --- | --- |
| 2560 px | x 672–1272 | x 1288–1888 | x 1288–1888 |
| 1440 px | x 112–712 | x 728–1328 | x 728–1328 |
| 390 px | x 5–385 | x 5–385, darunter | x 5–385 |

Bei 2560 px waren mit v9 beide Inhalte 1257 px breit. Die Vergleichsbilder verwenden das auf 428 erfasste Widget-Markup und statische Ausschnitte der sichtbaren Express-Buttons. Der Browsertest prüfte die Breiten 390, 700, 768, 820, 1246, 1440 und 2560 px. Die native Sichtprüfung des ausgelieferten v10 steht aus. [Breit vorher](Breit-v9.png) · [Breit nachher](Breit-v10.png) · [Desktop](Desktop-v10.png) · [Mobil](Mobil-v10.png)

## Ausgangsstand für LiveShopping und Raster mit v9

Der geöffnete Chrome-Warenkorb auf Testpluginset 428 lieferte die Vorher-Aufnahmen und die ShopBuilder-Struktur. Der damalige Nachher-Vergleich lief in lokalem Chrome mit Checkout-CSS v9 und dem neuen Include. Tablet und Mobil sind emulierte Ansichten. Auf 428 waren drei der vier Angebote sichtbar.

## Warenkorb

ShopBuilder teilte den Desktop-Warenkorb bereits in zwei gleiche Spalten. Die bisherige Express-Regel begrenzte aber den gesamten Inhalt der rechten Spalte auf 600 px. Zusätzlich erzeugte die Spaltenpolsterung einen Mittelabstand. Im ausdrücklich gekennzeichneten Raster trennt jetzt ein 16 px breiter Abstand beide gleich breiten Inhaltsflächen. Außen bleiben je 15 px und mobil je 5 px. Die gespeicherten Widgets bleiben an ihrem Platz. Die dokumentierte Breitenbegrenzung der sichtbaren Amazon-Fläche gilt weiterhin.

| Ansicht | Inhaltsbreite links / rechts auf 428 | Inhaltsbreite links / rechts lokal mit v9 | Mitte lokal |
| --- | ---: | ---: | --- |
| Desktop, 1440 px | 682,3 / 600 px | 689,5 / 689,5 px | 16 px |
| Tablet, 820 px | 372,3 / 372,3 px | 379,5 / 379,5 px | 16 px |
| Mobil, 390 px | 364,7 / 364,7 px | 365 / 365 px | gestapelt |

Die lokalen Bildschirmaufnahmen verwenden die auf ganze CSS-Pixel gerundeten Inhaltsbreiten der Vorschau von 1425, 805 und 375 px. Alle drei lokalen Größen blieben ohne horizontalen Seitenüberlauf. Im Kontrollraster ohne `o46-basket-layout` blieb die Breitenbegrenzung auf 600 px wirksam.

| Ansicht | 428 vorher | Lokal vorher, gleicher Ausschnitt | Lokal nachher |
| --- | --- | --- | --- |
| Desktop | [Aufnahme](428-vorher-desktop.jpg) | [Aufnahme](lokal-vorher-desktop.png) | [Aufnahme](lokal-nachher-desktop.png) |
| Tablet | [Aufnahme](428-vorher-tablet.jpg) | [Aufnahme](lokal-vorher-tablet.png) | [Aufnahme](lokal-nachher-tablet.png) |
| Mobil | [Aufnahme](428-vorher-mobil.jpg) | [Aufnahme](lokal-vorher-mobil.png) | [Aufnahme](lokal-nachher-mobil.png) |

## LiveShopping

Die Ansicht mit vier einzelnen Code-Widgets auf 428 reservierte auch für das fehlende Angebot eine Spalte. Der neue Include gibt je eine bestehende Produktkarte pro aktivem Angebot aus, in der Reihenfolge der übergebenen IDs. Auf Desktop und ausreichend breitem Tablet passen vier Karten in eine Reihe. Mobil passen zwei Karten nebeneinander. Bei ein, zwei oder drei Angeboten zentriert das Raster jede belegte Reihe und hält die Kartenbreite konstant.

Der Vergleich zeigt die drei auf 428 verfügbaren Angebote. Die lokalen Aufnahmen kombinieren die gerenderte Struktur des neuen Twig-Grids mit den auf 428 erfassten Karteninhalten und Produktbildern. [428 vorher](428-angebote-vorher.jpg) · [Desktop lokal nachher](lokal-angebote-desktop.png) · [Mobil lokal nachher](lokal-angebote-mobil.png)

### Bedienung auf 428 vor der Umstellung

Im Quickview wurde der Pouf für 3,99 € in den bereits geöffneten Warenkorb gelegt. Die zweite Position erschien sofort. Der Warenwert stieg von 19,98 € auf 23,97 €, die Gesamtsumme von 26,97 € auf 30,96 € und die Ersparnis von 40,00 € auf 51,00 €. Die Versandkosten blieben 6,99 €. Bis zur Versandfreiheit fehlten 30,03 € und der Header zeigte drei Stück. Nach dem Entfernen der Testposition stimmten Warenkorb und Header wieder mit dem Ausgangszustand überein. Merken und Entfernen des Poufs sowie die Variantenwahl „Blau/Rot/Weiß“ beim Football-Helm wurden in der Vorschau geprüft.

### Lokale Tests mit dem neuen Include

- Unter Twig 2.16.1 und 3.30.0 bestanden jeweils 135 Startseiten- und 75 Warenkorbvergleiche, vier Prüfungen für ungültige Angebote, ID-Reihenfolge und leere Listen sowie zwei Prüfungen zur Fehlerweitergabe. Abgedeckt waren DE, EN, FR, IT und ES mit EUR, USD und CHF. Die normalisierten Karteninhalte der Warenkorbangebote entsprachen den bisherigen Einzelkarten einschließlich Produktlinks, Quickview, Merken-Aktion, Preisen, UVP, Größen, Bildern und Herstellerlogos.
- Der Browser prüfte bei 390, 820 und 1440 px jeweils ein, zwei, drei und vier Angebote. Alle zwölf Kombinationen hatten gleiche Kartenbreiten und zentrierte Reihen. Mobil belegte beispielsweise bei drei Angeboten die dritte Karte die Mitte der zweiten Reihe.
- Der Kauf aus dem neuen Grid durchlief die Theme-Klickhandler und die Ceres-Warenkorbkomponenten mit lokalen IO-Testantworten. Ein Quickview-Abruf und ein Hinzufügen der Variante 110007 mit Menge eins genügten. Die beiden Positionen standen bei 48 € und 17 €, die Gesamtsumme bei 65 €, die Versandkosten bei 0 €, die Ersparnis bei 20 € und der Header bei zwei Stück. Die Seite blieb im Warenkorb, ohne erneutes Auslesen der Sitzung.

### Aufwand bei vier aktiven Angeboten

Die Werte stammen aus der instrumentierten Twig-Ausführung mit vier aktiven Angeboten für DE und EUR. Die Referenz verwendet vier Aufrufe des bestehenden Einzeltemplates mit der bisherigen Vorbereitung pro Widget. Die HTML-Größe mit Widget-Hüllen bildet die sichtbare ShopBuilder-Verschachtelung nach.

| Messwert | Vier Einzelwidgets | Gemeinsames Grid |
| --- | ---: | ---: |
| Übersetzungsaufrufe | 28 | 5 |
| Währungsgetter | 4 | 1 |
| Zugrunde liegende Währungsaufbereitung im Test | 1 | 1 |
| LiveShopping-Serviceaufrufe | 4 | 4 |
| Attributabfragen über den bestehenden Service | 4 einzeln | 1 Sammelaufruf für 4 Artikel |
| Auflösungen des Herstellerlogo-Pfads | 4 | 1 |
| Twig-Ausgabe ohne ShopBuilder-Hüllen | 12.360 Byte | 12.383 Byte |
| HTML mit nachgebildeten ShopBuilder-Hüllen | 12.970 Byte | 12.479 Byte |
| Kartenbedingte Browserrequests vor dem Scrollen | 0 | 0 |
| Kartenbedingte Browserrequests beim Einblenden | 5 | 5 |

Die fünf Ressourcen waren vier verschiedene Produktbilder und ein gemeinsames Herstellerlogo. Beide Varianten liefen in frischen lokalen Browserkontexten mit denselben Daten und dem Lazy Loader des Themes. Die vier Angebote verursachten keine zusätzlichen Datenabrufe. Datenbanklaufzeiten und native Serverantwortzeiten wurden nicht erhoben.

Der Asset-Abgleich und `git diff --check` bestanden. Beim Erstellen der Screenshots waren temporäre Chrome-Bildkopien abgelaufen. Die Aufnahmen wurden mit den bereits identifizierten Shopbildern erneut erzeugt und kontrolliert.

## Einbau im ShopBuilder

Der neue Include gehört in **ein Code-Widget über die volle Angebotsbreite**. Die vier bisherigen Einzelwidgets und deren Vier-Spalten-Hülle werden damit ersetzt. Der Startseiten-Include bleibt wie bisher. Codex hat keine ShopBuilder-Inhalte geändert und kein Deployment ausgelöst. Die native Abnahme des neuen Stands auf 428 steht aus.

```twig
{% include "GuardiansBasic::Category.Item.Partials.LiveShoppingGrid" with {
    'liveShoppingIds': [7, 8, 9, 10],
    'prioritizeFirstCardImage': false
} %}
```
