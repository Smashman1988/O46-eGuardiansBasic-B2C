# B2C · Header, Warenkorb und Kasse

Die Vorher-Aufnahmen stammen aus dem geöffneten Chrome-Tab auf Testpluginset 428 mit Main-CSS v8 und Checkout-CSS v5. Die Nachher-Aufnahmen stammen aus lokalem Chrome mit den gebauten CSS-Dateien v9 und v6. Desktop und Mobil wurden auf 428 mit 1680 und 390 CSS-Pixeln Browserbreite geprüft. Die mobile Ansicht wurde emuliert.

| Bereich | Desktop | Mobil |
| --- | --- | --- |
| Header | [Bildvergleich](Header-Desktop.png) | [Bildvergleich](Header-Mobil.png) |
| Warenkorb | [Bildvergleich](Warenkorb-Desktop.png) | [Bildvergleich](Warenkorb-Mobil.png) |
| Zahlungsarten | [Bildvergleich](Kasse-Desktop.png) | [Bildvergleich](Kasse-Mobil.png) |

## Merklistenlink

Das bisherige Icon war ein Umrisszeichen aus der Header-Schrift. Die Desktop-Regel färbte es grün, mobil erschien es im geprüften Warenkorb schwarz. Das Header-Template verwendet jetzt die gefüllte Außenkontur des bisherigen Herzens als eingebettetes SVG. Die Farbe `#de443a` entspricht dem aktiven Produktherz.

Der lokale Vergleich verwendete das Header-Markup aus dem Warenkorb von 428 und das neue Twig-Icon. Das Herz blieb 35 × 35 px groß. Die Positionen von Herz, Beschriftung, Logo und Kontolink sowie die Headerhöhe waren vor und nach der Änderung gleich. Der Link führte weiterhin auf `/merkliste/`. Leere und gefüllte Merkliste ergaben dieselbe rote Füllung. Tab und Umschalt+Tab zeigten die 2 px breite Fokuskontur. Die Übersetzungen waren in DE, EN, FR, IT und ES identisch zum Ausgangsstand.

## Express-Button

Auf 428 hatten „zur Kasse“, der Amazon-Wrapper und das äußere Amazon-Element dieselbe linke Kante und dieselbe Breite. Desktop waren das 663,6 px, mobil 364,7 px. Das Theme gibt dem äußeren Element bereits 100 % Breite und 50 px Höhe. Mobil schloss auch die sichtbare goldene Fläche bündig ab.

Bei Checkout-CSS v6 endete die goldene Fläche im breiten Desktop-Container vor der rechten Kante. Die Inline-Breite von 500 px betraf das äußere Element. Die Messung der tatsächlich dargestellten Fläche und die Korrektur mit v7 sind unten dokumentiert.

Die lokale Breitenprobe verwendete statische Bildausschnitte der sichtbaren Express-Elemente von 428. Der Vergleich der Spaltenkanten und der lokalen Vorher-/Nachher-Bilder ergab keine Änderung. Es wurde kein Anbieter-Skript im lokalen Vergleich ausgeführt.

## Logos in der Kasse

Der alte CSS-Selektor erwartete eine andere Verschachtelung und beschränkte sich außerdem auf die zweite Listenposition. Auf 428 steht ein `fieldset` zwischen der Liste und ihrem Container. Das Amazon-Logo wurde bis zu 74 px hoch. Die neue Regel greift an der Logospalte der Zahlungsart, begrenzt Bilder auf 40 px Höhe sowie die verfügbare Spaltenbreite und erhält das Seitenverhältnis. Das Bild wird als Block dargestellt, sodass unter dem Logo kein Platz für eine Textgrundlinie reserviert wird.

| Zahlungsart | Logohöhe auf 428 Desktop / Mobil | Logohöhe lokal mit Checkout-CSS v6 Desktop / Mobil |
| --- | ---: | ---: |
| Banküberweisung | 35,3 / 31,5 px | 35,3 / 31,4 px |
| PayPal | 51 / 51 px | 40 / 40 px |
| Kreditkarte | 32 / 32 px | 32 / 32 px |
| SEPA | 32 / 31,6 px | 32 / 31,5 px |
| Google Pay | 40 / 40 px | 40 / 40 px |
| Amazon Pay | 74 / 66 px | 40 / 40 px |

Die Amazon-Zeile maß mit v5 auf 428 in beiden Ansichten 86,3 px. Im lokalen Vergleich maß sie jeweils 57 px. Er verwendete die Ceres-Listenstruktur, die sichtbaren Beschreibungen und Logoausschnitte von 428. Alle sechs Logos waren vertikal zentriert, die Texte hatten eine gemeinsame linke Kante, und der grüne Auswahlrahmen blieb erhalten. Keine der zwölf lokal geprüften Zeilen hatte horizontalen Überlauf.

## Dateien und Prüfungen

- Das Header-SVG steht in `resources/views/PageDesign/Partials/Header/Header.twig`, der Tastaturfokus in `resources/css/main.css` und die Logobegrenzung in `resources/css/checkout.css`.
- Der CSS-Build erzeugte `resources/css/main.min.css` und `resources/css/checkout.min.css` sowie deren Build-Kopien. `resources/asset-versions.json`, `resources/asset-manifest.json`, das Build-Manifest und die Stylesheet-Verweise in `resources/views/PageDesign/Partials/Head.twig` sind abgeglichen. Die Release Notes unter `meta/documents/changelog_de.md` und `meta/documents/changelog_en.md` sind aktualisiert.
- 300 Twig-Headerkontexte bestanden. In Chrome bestanden fünf vorhandene Header- und Layouttests mit einem Worker. Die beiden pixelgenauen Header-Referenzbilder wurden nach Prüfung der Differenz aktualisiert. Alle abweichenden Pixel lagen im 35 × 31 px großen Herzbereich.
- Der ergänzte Logotest in `tests/cross-browser/visual-surfaces.spec.cjs` bestand bei 320 und 754 px. Er prüft große und kleine Logos, deren Seitenverhältnis, vertikale Zentrierung und Textausrichtung.
- Beim Positionieren der nativen Kassenaufnahme liefen einzelne Fokus- und Wartebefehle in ein Zeitlimit. Nach dem Schließen des Adressdialogs konnten beide vollständigen Bildausschnitte gesichert und visuell kontrolliert werden.
- Asset-Abgleich und `git diff --check` bestanden. Codex hat weder die lokalen Änderungen übertragen noch ein Deployment ausgeführt.

## Native Nachprüfung nach der Bereitstellung von v9/v6

Im vom Nutzer geöffneten Chrome-Tab lud sowohl der Warenkorb als auch die Gastkasse die Ressourcen `/plugin/428/guardiansbasic/css/main.min.css?v=9` und `/plugin/428/guardiansbasic/css/checkout.min.css?v=6`. Geprüft wurden 1680 × 950 und mobil emulierte 390 × 844 CSS-Pixel.

| Messung auf 428 | Desktop | Mobil |
| --- | ---: | ---: |
| Headerhöhe vorher → jetzt | 63,98 → 63,98 px | 60,67 → 61,00 px |
| Gefülltes Herz | 35 × 35 px | 35 × 35 px |
| Abstand Merklistenlink zu Konto | 25 px | 13,9 px |
| Amazon-Logo in der Kasse | 59,8 × 40 px | 59,8 × 40 px |
| Amazon-Zeile vorher → jetzt | 86,3 → 56,3 px | 86,3 → 56,3 px |
| Wirksame Außenbreite des Express-Buttons | 663,6 px | 364,7 px |

Das Herz war in beiden Aufnahmen deckend rot (`#de443a`) mit sichtbarem Tastaturfokus. Position und Breite des Merklistenlinks stimmten auf ganze Pixel mit der Vorher-Messung überein. Die Navigationsflächen überlappten sich nicht. Der Header hatte 0 px horizontalen Überlauf.

Alle zwölf Logoansichten bewahrten die Proportionen des jeweiligen Bildes. Banküberweisung, PayPal, Kreditkarte, SEPA, Google Pay und Amazon Pay waren vertikal zentriert. Ihre Beschreibungen begannen auf einer gemeinsamen Achse und blieben innerhalb der jeweiligen Zeile. Liste, Zeilen und gesamte Kassenseite hatten 0 px horizontalen Überlauf. Der bestehende grüne Innenrahmen der bereits gewählten Amazon-Zeile entsprach der Vorher-Messung (`rgb(118, 174, 0)`, 1,5 px). Es wurde keine Zahlungsart gewechselt.

**Warenkorb auf breitem Desktop. Das Ziel gleicher sichtbarer Buttonbreiten ist verfehlt.** Im bereitgestellten Screenshot (2565 × 1423 Bildpixel) sind „zur Kasse“ und PayPal jeweils 1025 Bildpixel breit. Der goldene Amazon-Button ist einschließlich Rand rund 900 Bildpixel breit. Alle drei beginnen an derselben linken Kante. Die rechte Amazon-Kante endet rund 125 Bildpixel früher.

Die frühere Breitenmessung erfasste das äußere Amazon-Element. Dort hatte die Theme-Regel `.amazon-pay-button { width: 100% !important; }` Vorrang vor der Inline-Breite des SDK (Desktop 500 px, mobil 364,656 px). Der mobile Warenkorb als Gesamtseite hatte die zuvor dokumentierten 5 px Überbreite, der Header und das äußere Express-Element jeweils 0 px.

![Native Nachprüfung auf Testpluginset 428, Header und Gastkasse auf Desktop und Mobil](428-v9-v6.png)

## Warenkorb mit Checkout-CSS v7 · lokale Korrektur

Im geöffneten Chrome-Warenkorb auf 428 mit v6 maß die Spalte 683,33 CSS-Pixel. Der goldene Bereich im Shadow DOM hatte eine eigene Maximalbreite von 600 px. Bei 600 px Spaltenbreite verliefen die drei Kantenpaare nativ von x = 897 bis 1497. Mobil bei 390 px Viewport verliefen sie von x = 5 bis 369,67.

Checkout-CSS v7 begrenzt im B2C-Warenkorb den gemeinsamen Inhalt der ShopBuilder-Spalte mit Amazon-Button auf 600 px und zentriert ihn. In schmaleren Spalten nutzt die Übersicht weiterhin die verfügbare Breite. Damit stehen auch Gutschein, Summe und Checkout-Buttons in einer Flucht.

Im lokalen Chrome-Test bei 365, 600 und 683 px Spaltenbreite waren alle drei Kantenpaare gleich. Bei 683 px Spaltenbreite blieben 600 px sichtbare Buttonbreite. Der Test prüfte zusätzlich eine Seite ohne Warenkorbkennzeichnung und eine Spalte mit leerem Amazon-Wrapper. In beiden Fällen standen die vollen 683 px zur Verfügung. Der bestehende Test für Kassenlogos bestand ebenfalls.

Die Vorschau verwendet das gebaute v7-Stylesheet mit den gemessenen Spaltenbreiten und statischen Ausschnitten der tatsächlich gerenderten Express-Buttons von 428. [Desktop](Express-v7-Desktop.png) · [Mobil](Express-v7-Mobil.png)

Die native Prüfung der ausgelieferten v7 steht aus. Während der Messung lieferte 428 v6 aus.

Die spätere Geometrieprüfung des eigens markierten Warenkorbrasters mit 16 px Mittelabstand ist zusammen mit dem LiveShopping-Vergleich dokumentiert. [Warenkorbraster und LiveShopping](../warenkorb-liveshopping/Pruefung.md)
