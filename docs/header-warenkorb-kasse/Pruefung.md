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

Im breiten Desktop-Container endete die goldene Fläche vor der rechten Kante. Das SDK setzte am Element eine Inline-Breite von 500 px. Amazon dokumentiert für diese Integration einen unterstützten Breitenbereich von 150 bis 500 px. Eine weitere Breitenregel am Shop-Container würde diese Grenze nicht aufheben. Der Express-Button behält deshalb seine bestehende Darstellung. [Amazon Pay – Responsive button logic](https://developer.amazon.com/docs/amazon-pay-checkout/amazon-pay-script.html#responsive-button-logic)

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

Die Amazon-Zeile maß auf 428 in beiden Ansichten 86,3 px. Im lokalen Vergleich maß sie jeweils 57 px. Er verwendete die Ceres-Listenstruktur, die sichtbaren Beschreibungen und Logoausschnitte von 428. Alle sechs Logos waren vertikal zentriert, die Texte hatten eine gemeinsame linke Kante, und der grüne Auswahlrahmen blieb erhalten. Keine der zwölf lokal geprüften Zeilen hatte horizontalen Überlauf. Die endgültigen Zeilenhöhen mit den neuen Assets im bereitgestellten Shop sind noch offen.

## Dateien und Prüfungen

- Das Header-SVG steht in `resources/views/PageDesign/Partials/Header/Header.twig`, der Tastaturfokus in `resources/css/main.css` und die Logobegrenzung in `resources/css/checkout.css`.
- Der CSS-Build erzeugte `resources/css/main.min.css` und `resources/css/checkout.min.css` sowie deren Build-Kopien. `resources/asset-versions.json`, `resources/asset-manifest.json`, das Build-Manifest und die Stylesheet-Verweise in `resources/views/PageDesign/Partials/Head.twig` sind abgeglichen. Die Release Notes unter `meta/documents/changelog_de.md` und `meta/documents/changelog_en.md` sind aktualisiert.
- 300 Twig-Headerkontexte bestanden. In Chrome bestanden fünf vorhandene Header- und Layouttests mit einem Worker. Die beiden pixelgenauen Header-Referenzbilder wurden nach Prüfung der Differenz aktualisiert. Alle abweichenden Pixel lagen im 35 × 31 px großen Herzbereich.
- Der ergänzte Logotest in `tests/cross-browser/visual-surfaces.spec.cjs` bestand bei 320 und 754 px. Er prüft große und kleine Logos, deren Seitenverhältnis, vertikale Zentrierung und Textausrichtung.
- Beim Positionieren der nativen Kassenaufnahme liefen einzelne Fokus- und Wartebefehle in ein Zeitlimit. Nach dem Schließen des Adressdialogs konnten beide vollständigen Bildausschnitte gesichert und visuell kontrolliert werden.
- Asset-Abgleich und `git diff --check` bestanden. Die neuen Assets liegen lokal auf B2C `develop`. Es erfolgten kein Commit, Push, Merge, Sync oder Deployment.
