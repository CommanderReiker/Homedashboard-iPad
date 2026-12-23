# Home Dashboard iPad · V2.9.0

Eine konfigurierbare Home-Assistant-Karte für das iPad und für Smartphones im Hochformat. **Der öffentliche Code enthält keine Zuordnungen zu einer konkreten HA-Installation.** Entitäten werden im eigenen HA-Dashboard-YAML gespeichert und bleiben bei HACS-Updates erhalten.

![Dashboard mit ausschließlich synthetischen Beispieldaten](docs/demo.png)

## Neu in V2.9.0

In „Strom, BKW & Batterie“ steht unter den monatlichen Ladekosten des Autos auf Wunsch die geladene Energie in kWh. Die kleine graue Zeile erscheint, sobald `entities.vehicle_charged_month` einem Monatszähler zugeordnet ist.

[Monatszähler einrichten](docs/CONFIGURATION.md#auto-ladekosten-mit-home-assistant-helfern) · [Releasehinweise V2.9.0](docs/releases/v2.9.0.md)

## Neu in V2.8.1

Auf dem iPad im Querformat hat der Verbrauch mehr Platz für die Einheit kWh. Kleinere Abstände in „Strom, BKW & Batterie“ halten die Stromkosten für heute, den Monat und das Auto vollständig sichtbar. Die iPhone-Ansicht bleibt unverändert.

[Releasehinweise V2.8.1](docs/releases/v2.8.1.md)

## Neu in V2.8.0

Auf dem iPhone im Hochformat stehen die Kacheln untereinander. Alle sind direkt sichtbar und lassen sich durch Scrollen erreichen. Die Reihenfolge in „Zuhause“ ist Raumklima mit Lüftung, Energie, Strompreis, Auto, Wetter, Regenradar und Kalender. Die Heizung zeigt vier Diagramme untereinander. Die Batterieansicht erhält größere Schaltflächen und eine mehrzeilige Legende.

Die mobile Ansicht aktiviert sich automatisch bei höchstens 500 CSS-Pixeln Breite im Hochformat. Das iPad im Vollbild und die bisherige Querformatansicht bleiben unverändert. Die vorhandene Dashboard-YAML gilt für alle Geräte.

[Mobile Vorschau mit Testdaten](docs/phone-demo.png) · [Releasehinweise V2.8.0](docs/releases/v2.8.0.md)

## Neu in V2.7.0

- „Zuhause“ zeigt auf Wunsch die Lüftung direkt über dem Außensensor an. Ein Ventilatorsymbol, fünf Balken und die Stufenzahl ergänzen den Betriebsmodus.
- Die Karte liest die Helligkeit einer lokal zugeordneten Licht-Entität. Bei 50 % ist die Lüftung aus, darüber läuft die Thermolüftung und darunter die Entlüftung.
- Die Option [`ventilation_entity`](docs/CONFIGURATION.md#lüftung) aktiviert die Anzeige. Ohne diesen Eintrag bleibt die bisherige Ansicht erhalten.

[Releasehinweise V2.7.0](docs/releases/v2.7.0.md)

## Neu in V2.6.0

- **Strom, BKW & Batterie** zeigt unter **Stromkosten** die Spalten **heute**, **Monat** und **Auto**.
- Haushalts- und Auto-Monatskosten lassen sich über optionale Sensorzuordnungen im eigenen Dashboard-YAML ergänzen. Eurobeträge erscheinen mit `€`.
- Die Konfigurationsanleitung enthält ein Beispiel für einen monatlichen Ladekostenzähler in Home Assistant. [Stromkosten konfigurieren](docs/CONFIGURATION.md#strom-bkw--batterie)

## Neu in V2.5.1

- Im Reiter **Batterie** steht die aktuelle Speicherphase farbig oben rechts im Diagramm, wie in der EcoFlow-Karte 3.8.0. Fehlt der aktuelle Status oder ist er veraltet, steht dort „Unbekannt“. Die vorhandene Dashboard-Konfiguration kann weiterverwendet werden.

## Neu in V2.5.0

- Dritter Reiter **Batterie** mit geschätzter Stromkostenersparnis und dem EcoFlow-V3-Verlauf für Preis, Ladezustand, Speicherphasen und Leistung. Der Diagnoseexport entfällt.
- Die Diagrammkarte ist in der Home-Dashboard-Ressource enthalten. Den Reiter im eigenen Dashboard-YAML ergänzen und die EcoFlow-Sensoren lokal zuordnen. [Batteriereiter einrichten](docs/CONFIGURATION.md#batteriereiter)

## Neu in V2.4.8

- Die Gute-Nacht-Kachel samt Skriptaufruf entfällt. Der freie Platz erweitert die Klimaübersicht auf zehn Temperaturzeilen plus PM2.5.
- Die Reihenfolge folgt der lokalen `rooms`-Liste. Den Außensensor zuletzt eintragen. PM2.5 erscheint automatisch direkt darüber. [Raumklima konfigurieren](docs/CONFIGURATION.md#räume)

## Neu in V2.4.7

- Einheitliche Y-Achsen aller vier Heizungsdiagramme von 18 bis 24 °C.
- Horizontale Gitternetzlinien im Abstand von 1 °C.
- Verbesserte Vergleichbarkeit der Temperaturverläufe zwischen den Räumen.
- Temperaturkurven außerhalb des definierten Wertebereichs werden grafisch abgeschnitten. Die tatsächlichen Messwerte bleiben unverändert.

Keine Änderungen an der lokalen YAML-Konfiguration erforderlich.

## Neu in V2.4.6

- Heizungsansicht: „Thermostat aktiviert“ oder „Thermostat deaktiviert“ direkt rechts neben dem Raumnamen, getrennt von „Heizt / Heizpause“.
- Status automatisch aus der lokal konfigurierten Climate-Entität; unbekannte Zustände bleiben ausdrücklich unbekannt. Keine YAML-Änderung nötig.
- [Thermostatstatus erklärt](docs/HEATING.md#thermostat-aktiviert-oder-deaktiviert); Heizungs-Beispielbild aktualisiert.

Weitere Details: [Releasehinweise V2.4.6](docs/releases/v2.4.6.md).

## Neu in V2.4.5

- Autokachel: „Heute geladen: … kWh“ statt „Heute … kWh“ für die heute geladene Energie.

Weitere Details: [Releasehinweise V2.4.5](docs/releases/v2.4.5.md).

## Neu in V2.4.4

- Sichtbare Überschrift „Raumklima“ entfernt; der frei gewordene Platz reicht für neun Temperaturzeilen plus PM2.5.
- Zusätzliche Temperatur direkt über PM2.5 über den bestehenden lokalen `rooms`-Block eintragen; Außensensor bleibt der letzte Eintrag.
- [YAML-Erweiterung](docs/CONFIGURATION.md#zusätzliche-temperatur-über-pm25) dokumentiert und Beispielbild oben erneuert.

Weitere Details: [Releasehinweise V2.4.4](docs/releases/v2.4.4.md).

## Neu in V2.4.3

- Zusammenhängende Heizphasen werden als homogene rote Flächen dargestellt, unabhängig von der Temperatur-Abtastrate.
- Auch kurze gemeldete Heizpausen und unbekannte Zustände bleiben als echte Unterbrechungen erhalten; keine zeitliche Glättung.
- Gilt für alle vier Heizungsregler; Beispielbilder und Dokumentation aktualisiert. Lokale YAML unverändert.

Weitere Details: [Releasehinweise V2.4.3](docs/releases/v2.4.3.md).

## Neu in V2.4.2

- Heizphasen aller vier Heizungsregler rot statt orange und mit höherer Deckkraft (42 % statt 18 %).
- Legende und aktiver Heizstatus passend rot; Heizungs-Beispielbild und Dokumentation aktualisiert.

Weitere Details: [Releasehinweise V2.4.2](docs/releases/v2.4.2.md).

## Neu in V2.4.1

- Mehr Höhe für den Kalender durch eine flachere Stromkachel.
- Bis zu vier Termine gleichzeitig, mit Tag/Uhrzeit neben dem Titel. Bei mehr Einträgen automatischer Seitenwechsel alle 15 Sekunden.
- Alle Stromwerte bleiben sichtbar; die lokale YAML bleibt unverändert. Beispielbild oben aktualisiert.

Weitere Details: [Releasehinweise V2.4.1](docs/releases/v2.4.1.md).

## Neu in V2.4.0

- Flachere Gute-Nacht-Kachel und mehr Höhe für Raumklima.
- Optionale PM2.5-Zeile direkt über dem letzten Raum-/Außensensor: aktueller Wert, Tages-Minimum und -Maximum aus der HA-Historie.
- Neue lokale Kartenoption `pm25`; acht Temperaturzeilen plus PM2.5 im iPad-Layout geprüft.
- [PM2.5 konfigurieren](docs/CONFIGURATION.md#pm25-mit-tages-minimum-und--maximum); das Beispielbild oben wurde mit synthetischen Werten erneuert.

Weitere Details: [Releasehinweise V2.4.0](docs/releases/v2.4.0.md).

## Neu in V2.3.0

- Kalender und Energiekachel tauschen ihre Positionen: **Strom, BKW & Batterie** steht jetzt mittig unter dem Preisdiagramm.
- Neu: Tagesverbrauch in kWh und Stromkosten für heute, über zwei lokale Sensorzuordnungen. BKW-Leistung, Tagesertrag und Speicher-SOC bleiben sichtbar.
- Kompakter Kalender darunter mit einem Termin pro Seite und automatischem Wechsel alle 15 Sekunden.
- [Konfiguration der neuen Werte](docs/CONFIGURATION.md#strom-bkw--batterie) und aktualisiertes Beispielbild oben; ausschließlich synthetische Testdaten.

Weitere Details: [Releasehinweise V2.3.0](docs/releases/v2.3.0.md).

## Neu in V2.2.0

- Eigener Reiter **Heizung** als zusätzliche HA-Ansicht: vier Automatikstatusfelder und vier flache Verlaufskacheln im 2×2-Raster.
- Ist- und Solltemperatur der letzten 24 Stunden, gemeldete Heizphasen und aktuelle Werte; ausschließlich Anzeige.
- Alle Entitäten bleiben in der eigenen lokalen Dashboard-Konfiguration. [Einrichtung und YAML-Beispiel](docs/HEATING.md).

![Heizungsansicht mit ausschließlich synthetischen Testdaten](docs/heating-demo.png)

Weitere Details: [Releasehinweise V2.2.0](docs/releases/v2.2.0.md).

## Neu in V2.1.2

- Fahrzeugname optional aus einer Text-Entität über `vehicle_name_entity`; Änderungen in Home Assistant werden automatisch angezeigt.
- Bei leerem oder nicht verfügbarem Zustand bleibt `vehicle_name` als Rückfallwert.

Weitere Details: [Releasehinweise V2.1.2](docs/releases/v2.1.2.md).

## Neu in V2.1.1

- Fahrzeugstatus neben dem Titel, damit er auf dem iPad nicht abgeschnitten wird.
- Fahrzeug-SOC: unter 20 % rot, von 20 bis unter 70 % gelb, ab 70 % grün.

Weitere Details: [Releasehinweise V2.1.1](docs/releases/v2.1.1.md).

## Funktionen

- Raumtemperatur, Luftfeuchte, CO₂ und optional Niederschlagsmenge sowie PM2.5; Tages-Min/Max für Temperatur und PM2.5 aus der HA-Historie.
- Tibber-Preisverlauf für heute und automatisch auch morgen, sobald Preise vorhanden sind. Antippen öffnet die Großansicht mit verschiebbarem Cursor, Zeitintervall und Preis in ct/kWh.
- Weather Radar Card mit DWD, 60 Minuten Vergangenheit, 60 Minuten Vorhersage und Zoomstufe 8.
- Stunden- und Tageswetter, Fahrzeugstatus, Strom-Tagesverbrauch, Tages- und Monatskosten, PV-Leistung, Tagesertrag und Speicher-SOC.
- Unter den monatlichen Ladekosten des Autos kann die [geladene Energie in kWh](docs/CONFIGURATION.md#strom-bkw--batterie) über `entities.vehicle_charged_month` angezeigt werden.
- Gemeinsame Kalenderliste für heute und morgen, automatischer Seitenwechsel.

Entwickelt für ein 9,7-Zoll-iPad im Querformat, beispielsweise iPad der 6. Generation. Browserdarstellung mit nachgebildeter HA-Kopf-/Seitenleiste bei 1024 × 768, 960 × 700 und 1280 × 800 geprüft. Kein Nachweis eines Tests auf einem physischen iPad oder mit einer bestimmten HA-Installation.

## HACS-Installation

1. HACS → ⋮ → Benutzerdefinierte Repositories.
2. `https://github.com/CommanderReiker/Homedashboard-iPad` mit Kategorie **Dashboard** hinzufügen.
3. **Home Dashboard iPad** herunterladen.
4. Die von HACS registrierte Ressource verwenden. Falls keine vorhanden ist, genau einmal als JavaScript-Modul eintragen:

   ```text
   /hacsfiles/Homedashboard-iPad/Homedashboard-iPad.js
   ```

5. Ein eigenes Dashboard mit einer Panel-Ansicht und `type: custom:home-dashboard` anlegen. Entitäten lokal konfigurieren, siehe [Konfiguration](docs/CONFIGURATION.md). Das öffentliche [Beispiel](dashboard/dashboard.example.yaml) verwendet ausschließlich erfundene IDs.
6. Browser vollständig neu laden. Die Karte zeigt die vollständige Versionsnummer an.

Die Weather Radar Card muss separat über HACS installiert sein. Wetter-, Tibber- und Kalenderintegrationen werden nicht durch die Karte installiert. Für den Preisverlauf wird die offizielle HA-Aktion `tibber.get_prices` benötigt. Ohne passende Konfiguration werden keine Kalender-, Wetter-, Tibber- oder Temperaturhistorienabfragen ausgelöst. Zur möglichen Erweiterung um Wolken siehe [Regenradar und Wolken](docs/CONFIGURATION.md#regenradar-und-wolken). Das Radar verwendet weiterhin die im eigenen HA vorhandene Kartenposition und kontaktiert seinen Datenanbieter.

## Updates und eigene Daten

HACS aktualisiert ausschließlich die allgemeine JavaScript-Datei. Das aktive Dashboard-YAML mit eigenen Entitäten bleibt in HA. Nach einem Update den Browser einmal vollständig neu laden: Eine geöffnete Seite führt sonst weiterhin den alten Programmcode aus. Sensorwerte aktualisieren sich unabhängig davon automatisch.

Keine privaten YAML-Dateien, Tokens, Adressen oder realen Haushaltskonfigurationen in dieses öffentliche Repository einchecken oder in Issues posten. Die Demo und das Beispiel enthalten nur synthetische Zuordnungen. Eine Sicherung der eigenen Konfiguration erfolgt über die persönlichen HA-Backups, nicht über das öffentliche Repo.

## iPad sperren

Eigenen HA-Benutzer ohne Administratorrechte verwenden. Für eine vollständig berührungsgesperrte Anzeige am iPad den **geführten Zugriff** aktivieren und dort **Berührung deaktivieren**. Ein normaler HA-Benutzer oder ausgeblendete Menüs allein verhindern nicht jede Gerätesteuerung.

## Entwicklung und Prüfungen

Node.js mit eingebautem Testrunner; keine npm-Abhängigkeiten:

```sh
npm run build
npm run check
npm run check:dist
npm test
```

Quellen: `www/home-dashboard/`. Deterministisches HACS-Artefakt: `dist/Homedashboard-iPad.js`. Der Build verpackt nur allgemeinen Code, keine Dashboard-YAML. Neue Versionen benötigen dieselbe Versionsnummer in `package.json`, `VERSION` und der Importkennung sowie Releasehinweise unter `docs/releases/vX.Y.Z.md`. Der Release-Workflow baut die getaggten Quellen und veröffentlicht das einzelne JavaScript-Asset.

Optionaler Offline-Browsercheck mit Python Playwright und Chromium unter `/usr/bin/chromium`:

```sh
HACS_BUNDLE=1 python tests/browser_smoke.py
HACS_BUNDLE=1 python tests/heating_browser.py
python tests/phone_browser.py
```

Die ersten beiden Prüfungen verwenden ohne `HACS_BUNDLE=1` die Quellversion und erzeugen die Beispielbilder für Zuhause und Heizung. Der Smartphone-Test prüft die HACS-Datei bei 320, 375, 390, 430 und 500 CSS-Pixeln Breite. Mit `PHONE_SCREENSHOTS` lässt sich ein Zielordner für die Aufnahmen bei 390 Pixeln angeben. Alle Prüfungen verwenden synthetische Daten in Chromium. Sie ersetzen keinen Test mit einer echten Home-Assistant-Installation oder auf iOS und iPadOS.
