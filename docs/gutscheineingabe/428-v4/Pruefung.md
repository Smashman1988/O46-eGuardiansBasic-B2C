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

Der lokale Browsertest misst die übersetzten Platzhalter im gerenderten Ceres-Feld. Mit v4 reproduzierte er den Fehler bereits im deutschen Warenkorb bei 580 px Spaltenbreite. Mit dem gebauten v5 bestanden Warenkorb und Kasse in allen fünf Sprachen, einschließlich der schmalen Spalten mit 295 und 325 px. Der Asset-Abgleich bestätigte die gebauten Min-Dateien und den Versionsverweis. Der native Nachweis auf 428 steht für v5 aus.

![Französisches und spanisches Gutscheinfeld bei 325 px Spaltenbreite, links v4 auf 428, rechts v5 im lokalen Browsertest](Gastkasse-FR-ES-Vergleich.png)
