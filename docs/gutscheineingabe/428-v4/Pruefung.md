# Gutscheineingabe in Warenkorb und Gastkasse

Am 29.11.2026 lud Chrome auf Testpluginset 428 in DE, EN, FR, IT und ES die Datei `/plugin/428/guardiansbasic/css/checkout.min.css?v=4`. Die Gastkasse wurde vom Warenkorb aus mit einer fiktiven E-Mail-Adresse geöffnet. Alle Maße sind CSS-Pixel. Die Mobilansichten stammen aus der Chrome-Viewport-Emulation.

## Nativ auf 428 mit v4

| Browserbreite | Spalte im Warenkorb | Spalte in der Gastkasse | Widget geschlossen → geöffnet → geschlossen |
| ---: | ---: | ---: | --- |
| 1680 | 663,6 | 757,3–757,5 | 45,3 → 45,3 → 45,3 px, einzeilig |
| 1024 | 390,3 | 429,3 | 45,3 → 97,3 → 45,3 px, Eingabe unter der Überschrift |
| 390 | 364,7 | 324,7 | 45,3 → 97,3 → 45,3 px, Eingabe unter der Überschrift |

In allen 30 Kombinationen aus Sprache, Seite und Browserbreite funktionierten Öffnen und Schließen. Überschrift, Button und Pfeil hatten jeweils Platz. Der Tastaturfokus war als 2 px breite olivgrüne Kontur sichtbar. Auf der fertig geladenen Seite blieb die Zahl der beobachteten Netzwerkressourcen in allen 30 Kombinationen vor dem Öffnen, nach dem Öffnen und nach dem Schließen gleich. Bei der französischen Gastkasse und dem italienischen Warenkorb lief die erste Messung noch während des Ladens. Die Wiederholungen auf der ruhenden Seite ergaben bei beiden jeweils zweimal null zusätzliche Ressourcen.

**Darstellungsfehler.** In der 324,7 px breiten Gastkassenspalte kürzte v4 den Platzhalter in allen fünf Sprachen. Am deutlichsten war das im Französischen. Auch im italienischen Warenkorb wurde der Platzhalter in einer 563,6 px breiten Spalte beim einzeiligen Öffnen gekürzt.

| Gastkasse bei 390 px | Textbreite des Platzhalters | Verfügbarer Platz im Feld | Fehlender Platz |
| --- | ---: | ---: | ---: |
| DE | 180,0 | 170,4 | 9,6 |
| EN | 127,3 | 114,1 | 13,2 |
| FR | 198,7 | 160,4 | 38,3 |
| IT | 173,9 | 158,5 | 15,4 |
| ES | 203,5 | 174,6 | 28,9 |

Die Textbreiten sind mit der im Theme verwendeten Open Sans Regular bei 15 px ermittelt. Der verfügbare Platz stammt aus dem gerenderten Eingabefeld nach Abzug von Rahmen und Innenabstand.

![Gutscheinfeld im deutschen Warenkorb und in der Gastkasse auf 428, jeweils geschlossen und geöffnet](Warenkorb-und-Gastkasse.png)

## Lokal korrigiert mit v5

Die bisherige Umschaltbreite und die festen Innenabstände ließen dem nativen Feld zu wenig Platz. Das Checkout-CSS schaltet jetzt bei 42,5 em Containerbreite in die gemeinsame Zeile. In schmaleren Feldern sparen kompaktere Abstände und das Ausblenden des zweiten Geschenksymbols im Button Platz. Bei besonders wenig Platz darf der Button unter das Feld wechseln. Das Gutschein-Icon der Überschrift bleibt sichtbar.

Der lokale Browsertest misst die übersetzten Platzhalter im gerenderten Ceres-Feld. Mit v4 reproduzierte er den Fehler bereits im deutschen Warenkorb bei 580 px Spaltenbreite. Mit dem gebauten v5 bestanden Warenkorb und Kasse in allen fünf Sprachen, einschließlich der schmalen Spalten mit 295 und 325 px. Der Asset-Abgleich bestätigte die gebauten Min-Dateien und den Versionsverweis.

![Französisches und spanisches Gutscheinfeld bei 325 px Spaltenbreite, links v4 auf 428, rechts v5 im lokalen Browsertest](Gastkasse-FR-ES-Vergleich.png)

## Nativ auf 428 mit v5

Im geöffneten Chrome-Warenkorb und in der von dort aufgerufenen Gastkasse lud jede der fünf Sprachfassungen `/plugin/428/guardiansbasic/css/checkout.min.css?v=5`. Geprüft wurden 23 Darstellungen. Je Sprache wurden beide Seiten bei 390 und 1680 px Browserbreite geöffnet. Hinzu kamen der italienische Warenkorb bei 1440 px und die französische und spanische Gastkasse bei 360 px. Die schmalen Ansichten wurden mit der Chrome-Viewport-Emulation geprüft.

| Sprachfassung | Freier Platz hinter dem vollständigen Platzhalter im mobilen Warenkorb | Freier Platz in der mobilen Gastkasse |
| --- | ---: | ---: |
| DE | 83,8 px | 33,4 px |
| EN | 80,1 px | 39,4 px |
| FR | 55,0 px | 14,2 px |
| IT | 78,0 px | 36,1 px |
| ES | 64,4 px | 23,7 px |

Die Tabelle gilt für 390 px Browserbreite, entsprechend 364,7 px im Warenkorb und 324,7 px in der Gastkasse. Verglichen wurden die verfügbare innere Feldbreite und die Breite des tatsächlich gerenderten Platzhaltertextes in Open Sans Regular bei 15 px. Auch die drei zusätzlichen Ansichten zeigten die vollständigen Texte.

In allen zehn breiten Ansichten standen Überschrift, Eingabe, Button und Pfeil in einer Zeile. In allen 23 Ansichten lagen die Bedienelemente innerhalb des Widgets und überlappten sich nicht. Der Tastaturfokus auf der Überschrift war als 2 px breite olivgrüne Kontur sichtbar. Das Widget selbst hatte 0 px horizontalen Überlauf. Einzelne Gesamtseiten meldeten 5 px Überbreite, die beim Öffnen und Schließen gleich blieb.

![Checkout-CSS v5 auf 428 im breiten deutschen Warenkorb sowie in der schmalen französischen und spanischen Gastkasse](../428-v5/Gutscheinfeld-428.png)
