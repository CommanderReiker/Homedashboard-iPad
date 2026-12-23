# Lokale Konfiguration

Eigene Entitäts-IDs gehören in den **Rohkonfigurationseditor des eigenen HA-Dashboards**. Im öffentlichen Repository bleibt nur das neutrale Beispiel. Updates durch HACS ändern diese Einstellungen nicht.

## Ansicht auf dem Smartphone

Ab V2.8.0 zeigt „Zuhause“ im Hochformat bis einschließlich 500 CSS-Pixeln alle Kacheln in einer Spalte. Die Raumzeilen wachsen bei längeren Namen mit. In „Heizung“ stehen oben vier Automatikfelder in zwei Reihen, darunter die vier Temperaturdiagramme. Im Batteriediagramm erhalten die Bedienelemente größere Touchflächen.

Die Ansicht richtet sich nach der verfügbaren Fenstergröße und wechselt beim Drehen automatisch. Auch ein sehr schmales Fenster im geteilten Bildschirm kann die mobile Ansicht aktivieren. Für das iPad im Vollbild bleibt das bisherige Layout erhalten. Die Konfiguration und die Entitätszuordnungen sind auf allen Geräten gleich.

## Kartenoptionen

| Option | Bedeutung / Standard |
| --- | --- |
| `type` | `custom:home-dashboard` |
| `view` | Standard `home`; `heating` für den separaten [Heizungsreiter](HEATING.md) |
| `heating` | Lokale Schalter- und Reglerzuordnungen für die Heizungsansicht; standardmäßig leer |
| `rooms` | Raumzeilen in Anzeigereihenfolge, mit dem Außensensor als letztem Eintrag |
| `pm25` | Optionale Sensor-ID für PM2.5 mit aktuellem Wert und Tages-Min/Max; nicht gesetzt |
| [`ventilation_entity`](#lüftung) | Optionale Licht-Entität für Betriebsmodus und Stufe der Lüftung in „Zuhause“ |
| `weather` | Eigene `weather`-Entität; standardmäßig nicht gesetzt |
| `calendars` | Liste eigener Kalender-IDs; standardmäßig leer |
| `battery_soc` | Sensor für Speicher-Ladezustand in Prozent; nicht gesetzt |
| `vehicle_name` | Feste Fahrzeugbezeichnung und Rückfallwert; Standard `Auto` |
| `vehicle_name_entity` | Optionale Text-Entität für den Fahrzeugnamen; hat bei gültigem Zustand Vorrang vor `vehicle_name` |
| `entities` | Objekt mit Sensor-/Statuszuordnungen, siehe unten; alle Werte standardmäßig nicht gesetzt |
| `price_factor` | Standard `100`: Tibber EUR/kWh zu ct/kWh |
| `tibber_home` | Exakter Antwortschlüssel bei mehreren Tibber-Häusern; sonst nicht nötig |
| `radar` | Einzelne Optionen überschreiben die unten beschriebenen Radar-Standardwerte |

## Räume

Eine Zeile enthält in dieser Reihenfolge:

```yaml
rooms:
  - [Raumname, sensor.demo_temperature, sensor.demo_humidity, sensor.demo_co2]
  - [Außen, sensor.demo_outside_temperature, sensor.demo_outside_humidity, null, sensor.demo_rain_today]
```

Die IDs sind Platzhalter und müssen lokal durch eigene ersetzt werden. Bei fehlendem CO₂-Sensor `null` verwenden. Die optionale fünfte ID zeigt Niederschlag statt CO₂. Bis zu zehn Temperaturzeilen mit PM2.5 und Lüftung sind im iPad-Layout geprüft. Viele weitere Zeilen oder vergrößerte Systemschrift können mehr Platz benötigen. Die Historie wird nur für die angegebenen Temperatursensoren und den optionalen PM2.5-Sensor abgefragt.

Erwartete Einheiten: Temperatur °C, Feuchte %, CO₂ ppm. Niederschlag verwendet die Einheit des Sensors, ersatzweise mm. CO₂-Farben: unter 1000 ppm grün, ab 1000 ppm gelb, ab 2000 ppm rot. Fehlende oder nicht verfügbare Messwerte erscheinen als `—`.

### Zusätzliche Temperatur über PM2.5

Die Karte übernimmt die Anzeigereihenfolge direkt aus der lokalen `rooms`-Liste. Für eine alphabetische Anzeige die Innenräume dort nach Namen sortieren und den Außensensor zuletzt eintragen.

Im **bestehenden** lokalen `rooms:`-Block vor dem letzten Eintrag (Außensensor) eine weitere Zeile ergänzen:

```yaml
# Innerhalb der vorhandenen rooms-Liste zwischen den Innenräumen:
- [Zusatz, sensor.demo_extra_temperature, null, sensor.demo_extra_co2]
```

Den Namen und die Sensor-IDs durch eigene Werte ersetzen. Es ist kein neuer Konfigurationsschlüssel nötig. `null` steht für nicht konfigurierte Luftfeuchte- und CO₂-Sensoren; bei Bedarf dort ebenfalls eigene Sensoren eintragen. Die zusätzliche Temperatur zeigt wie die übrigen Zeilen Tages-Min/Max aus der HA-Historie.

Sind beide optionalen Zeilen konfiguriert, endet die Anzeige mit **PM2.5 → Lüftung → Außensensor**. Ein vollständiges Beispiel mit zehn Temperaturzeilen steht in [dashboard.example.yaml](../dashboard/dashboard.example.yaml).

### Lüftung

Ab V2.7.0 lässt sich die Lüftung in der Raumklima-Kachel von „Zuhause“ anzeigen. In der bestehenden Karte auf derselben Ebene wie `rooms` und `pm25` die folgende Zeile ergänzen. Den Platzhalter lokal durch die eigene Licht-Entität ersetzen.

```yaml
ventilation_entity: light.demo_ventilation
```

Die Zeile erscheint auch ohne PM2.5. Sie zeigt den Betriebsmodus und bei laufender Lüftung die Stufe als Zahl und als fünf Segmente. Ohne Zuordnung entfällt die Zeile. Die Karte liest nur den aktuellen Zustand, sendet keine Steuerbefehle an die Lüftung und fragt keine Lüftungshistorie ab.

| Helligkeit | Anzeige | Stufen in derselben Reihenfolge |
| --- | --- | --- |
| 60 %, 70 %, 80 %, 90 %, 100 % | Thermolüftung (Türkis) | 1, 2, 3, 4, 5 |
| 50 % | Aus (Grau) | – |
| 40 %, 30 %, 20 %, 10 %, 0 % | Entlüftung (Blau) | 1, 2, 3, 4, 5 |

Die Karte rundet das Home-Assistant-Attribut `brightness` (0 bis 255) auf den nächsten Zehnerschritt in Prozent. So entsprechen sowohl 127 als auch 128 der Mittelstellung „Aus“.

**Besonderheit bei 0 %**

Home Assistant meldet Licht-Entitäten bei 0 % häufig als `off`. Die Karte interpretiert `off` deshalb als Entlüftung auf Stufe 5, auch wenn noch eine alte Helligkeit gespeichert ist. Bei unbekannter oder nicht verfügbarer Entität sowie bei fehlender oder ungültiger Helligkeit im Zustand `on` zeigt sie „Unbekannt“ in Gelb.

### PM2.5 mit Tages-Minimum und -Maximum

Die optionale PM2.5-Zeile steht vor der Lüftung und dem letzten Eintrag von `rooms`. Den Außensensor deshalb als letzte Raumzeile belassen.

Die Sensor-ID auf **Kartenebene** neben `weather`, `battery_soc` und `rooms` ergänzen, nicht unter `entities` oder in der Raumliste:

```yaml
type: custom:home-dashboard
pm25: sensor.demo_pm25  # lokal durch die eigene Sensor-ID ersetzen
```

Die Zeile zeigt **PM2.5**, den aktuellen Wert sowie **Min heute** und **Max heute**. Die Einheit kommt aus `unit_of_measurement` des Sensors, ersatzweise `µg/m³`. Es erfolgt keine Einheitenumrechnung oder Bewertung mit Gesundheitsgrenzwerten.

Die Tagesextrema werden aus der HA-Historie **ab Mitternacht in der HA-Zeitzone bis jetzt** berechnet, zusammen mit den Temperatur-Min/Max-Werten in einer gemeinsamen Abfrage. Das geschieht alle 15 Minuten, solange die Seite aktiv ist; der aktuelle Wert aktualisiert sich unabhängig davon mit den HA-Zuständen. Voraussetzung für Tages-Min/Max ist, dass der HA-Recorder den PM2.5-Sensor aufzeichnet. Es sind die Extrema der verfügbaren aufgezeichneten Werte, keine Hochrechnung.

Unbekannte oder nicht verfügbare Zustände erscheinen als `—`; echte Nullwerte bleiben `0,0`. Bei leerer Historie oder fehlgeschlagenem Abruf erscheinen die Tagesextrema als `—`. Ein Abruffehler erhält zusätzlich einen Hinweis in der Raumklima-Kachel. Ohne `pm25`-Zuordnung entfällt die zusätzliche Zeile und es wird dafür keine Historie angefragt. PM2.5 lässt sich auch ohne konfigurierte Temperaturzeilen anzeigen.

## Strompreis, PV und Fahrzeug

Ab V2.1.2 kann der Fahrzeugname aus einer Text-Entität kommen. Beide Optionen stehen direkt in der Kartenkonfiguration, auf derselben Ebene wie `weather`:

```yaml
type: custom:home-dashboard
vehicle_name: Auto
vehicle_name_entity: input_text.demo_vehicle_name
```

Die Entitäts-ID durch den eigenen Text-Helfer ersetzen. Angezeigt wird dessen Zustand, nicht sein `friendly_name`. Änderungen werden mit den HA-Zustandsaktualisierungen übernommen. Fehlt die Entität oder ist ihr Zustand leer, `unknown` oder `unavailable`, erscheint stattdessen `vehicle_name`. Ohne `vehicle_name_entity` bleibt der feste Name erhalten.

Unter `entities` stehen folgende optionalen Schlüssel:

```yaml
entities:
  current_price: sensor.demo_current_price
  pv_power: sensor.demo_pv_power
  pv_energy_today: sensor.demo_pv_energy_today
  electricity_consumption_today: sensor.demo_electricity_consumption_today
  electricity_cost_today: sensor.demo_electricity_cost_today
  electricity_cost_month: sensor.demo_electricity_cost_month
  vehicle_range: sensor.demo_vehicle_range
  vehicle_soc: sensor.demo_vehicle_soc
  vehicle_plug: binary_sensor.demo_vehicle_plug
  vehicle_charging: binary_sensor.demo_vehicle_charging
  vehicle_target_soc: sensor.demo_vehicle_target_soc
  vehicle_charged_today: sensor.demo_vehicle_charged_today
  vehicle_charging_cost_month: sensor.demo_vehicle_charging_cost_month
  vehicle_charged_month: sensor.demo_vehicle_charged_month
```

Die Autokachel beschriftet `entities.vehicle_charged_today` ab V2.4.5 mit „Heute geladen: … kWh“. Sensorzuordnung, Wert und Nachkommastelle bleiben unverändert.

Der aktuelle Preis wird in ct/kWh erwartet, die PV-Leistung in W, Ertrag und Verbrauch in kWh, die Kosten als Geldbeträge, die Fahrzeugreichweite in km und Ladezustände in Prozent. Die beiden Fahrzeug-Statussensoren verwenden `on`/`off`. Nicht vorhandene Zuordnungen können entfallen oder `null` sein.

Der Preisverlauf wird mit `tibber.get_prices` getrennt vom aktuellen Preissensor abgefragt. Der Abruf ist aktiviert, wenn `entities.current_price` oder `tibber_home` konfiguriert ist. Bei mehreren Tibber-Häusern `tibber_home` setzen, damit keine falsche Auswahl erfolgt. Preise und Termine werden alle fünf Minuten, Wetter alle 30 Minuten und Temperatur-Min/Max alle 15 Minuten angefragt, solange die Seite aktiv ist.

### Strom, BKW & Batterie

**Strom, BKW & Batterie** steht zwischen dem Preisdiagramm und dem Kalender. Die Zeile **Stromkosten** zeigt ab V2.6.0 die Spalten **heute**, **Monat** und **Auto**.

Die Energiekachel zeigt:

| Wert | Lokale Zuordnung | Erwarteter Sensorwert |
| --- | --- | --- |
| Verbrauch heute | `entities.electricity_consumption_today` | Numerische Tagessumme in kWh |
| Stromkosten heute | `entities.electricity_cost_today` | Numerische Kostensumme für heute in der Geldeinheit des Sensors |
| Stromkosten Monat | `entities.electricity_cost_month` | Numerische Kostensumme für den laufenden Kalendermonat |
| Stromkosten Auto | `entities.vehicle_charging_cost_month` | Numerische Ladekosten des Autos im laufenden Kalendermonat |
| Geladene Energie unter den Autokosten | `entities.vehicle_charged_month` | Geladene kWh im laufenden Kalendermonat |
| BKW-Leistung | `entities.pv_power` | Aktuelle Leistung in W |
| Ertrag heute | `entities.pv_energy_today` | Tagesertrag in kWh |
| Speicher-SOC | `battery_soc` | Ladezustand in Prozent; weiterhin auf Kartenebene |

Die optionalen Monatszuordnungen im bestehenden `entities:`-Block der lokalen Karte ergänzen und die Beispiel-IDs durch die eigenen Sensoren ersetzen. Ohne `vehicle_charged_month` bleibt die zusätzliche Zeile unter **Auto** ausgeblendet. [Vollständiges Dashboard-Beispiel](../dashboard/dashboard.example.yaml)

Die Karte übernimmt Verbrauch und Kosten direkt aus den Sensorzuständen und zeigt sie mit zwei Nachkommastellen an. Der jeweilige Home-Assistant-Sensor übernimmt die Tages- oder Monatsabgrenzung und bei variablen Tarifen die Berechnung mit den zeitabhängigen Preisen.

Für die Kosten verwendet die Karte `unit_of_measurement` des Sensors, ersatzweise die HA-Währung und schließlich `€`. Sie schreibt `EUR` als `€` aus und übernimmt den Betrag in der gelieferten Einheit. Fehlende Zuordnungen und Zustände wie `unknown` oder `unavailable` erscheinen als `—`. Echte Nullwerte bleiben sichtbar. Die Anzeige aktualisiert sich mit den HA-Zuständen.

#### Auto-Ladekosten mit Home-Assistant-Helfern

Unter **Auto** steht der Monatsbetrag und darunter klein in Grau die geladene Energie. Wer bereits einen Monatszähler in kWh hat, kann ihn direkt unter `entities.vehicle_charged_month` eintragen. Im folgenden Beispiel nutzen beide Monatszähler dieselbe geschätzte Ladeleistung. Home Assistant summiert die Leistung über die Zeit zu kWh. Für die Kosten multipliziert es die Leistung vor der Summierung mit dem jeweils gültigen Strompreis.

In der eigenen `configuration.yaml` die beiden Platzhalter durch einen Leistungssensor in W oder kW und einen Preissensor in EUR/kWh ersetzen. Im Beispiel beginnt die Erfassung bei mehr als 9 kW und begrenzt die angesetzte Ladeleistung auf 11 kW. Diese Werte an die Messdaten und die Wallbox anpassen. Bereits vorhandene Abschnitte `template:`, `sensor:` und `utility_meter:` um die jeweiligen Einträge ergänzen.

```yaml
template:
  - variables:
      wirkleistung: sensor.demo_gesamtwirkleistung
      strompreis: sensor.demo_strompreis_euro_pro_kwh
    sensor:
      - name: Demo Auto Ladeleistung
        unique_id: demo_auto_ladeleistung
        default_entity_id: sensor.demo_auto_ladeleistung
        device_class: power
        state_class: measurement
        unit_of_measurement: kW
        availability: >-
          {{ is_number(states(wirkleistung))
             and state_attr(wirkleistung, 'unit_of_measurement') in ['W', 'kW'] }}
        state: >-
          {% set divisor = 1000 if state_attr(wirkleistung, 'unit_of_measurement') == 'W' else 1 %}
          {% set gesamt_kw = (states(wirkleistung) | float(0)) / divisor %}
          {{ ([gesamt_kw, 11] | min) if gesamt_kw > 9 else 0 }}
      - name: Demo Auto Ladekosten pro Stunde
        unique_id: demo_auto_ladekosten_pro_stunde
        default_entity_id: sensor.demo_auto_ladekosten_pro_stunde
        unit_of_measurement: 'EUR/h'
        availability: >-
          {{ is_number(states('sensor.demo_auto_ladeleistung')) and is_number(states(strompreis)) }}
        state: >-
          {{ (states('sensor.demo_auto_ladeleistung') | float(0)) * (states(strompreis) | float(0)) }}

sensor:
  - platform: integration
    source: sensor.demo_auto_ladeleistung
    name: Demo Auto Ladeenergie Gesamt
    unit_time: h
    method: left
    round: 6
    max_sub_interval:
      minutes: 1

  - platform: integration
    source: sensor.demo_auto_ladekosten_pro_stunde
    name: Demo Auto Ladekosten Gesamt
    unit_time: h
    method: left
    round: 6
    max_sub_interval:
      minutes: 1

utility_meter:
  demo_vehicle_charged_month:
    source: sensor.demo_auto_ladeenergie_gesamt
    cycle: monthly
    periodically_resetting: false

  demo_vehicle_charging_cost_month:
    source: sensor.demo_auto_ladekosten_gesamt
    cycle: monthly
    net_consumption: true
    periodically_resetting: false
```

Wer das bisherige Kostenbeispiel nutzt, übernimmt die eigenen Schwellenwerte in den neuen Leistungssensor und aktualisiert das vorhandene Kostentemplate. Die bisherigen Gesamtkosten- und Monatszähler können bestehen bleiben. Nach der Konfigurationsprüfung und dem Neustart die Entitäts-IDs unter **Entwicklerwerkzeuge → Zustände** prüfen und im bestehenden `entities:`-Block der Dashboard-Karte eintragen.

```yaml
  vehicle_charging_cost_month: sensor.demo_vehicle_charging_cost_month
  vehicle_charged_month: sensor.demo_vehicle_charged_month
```

Jeder Zähler erfasst Werte ab seiner Einrichtung. Wer den kWh-Zähler im laufenden Monat ergänzt, sieht im ersten Monat nur die seitdem geladene Energie. Bei Verwendung der Gesamtwirkleistung kann auch anderer Haushaltsverbrauch in die Schätzung eingehen. Bis einschließlich 9 kW zählt das Beispiel 0 kWh und 0 €.

### Strompreise vergrößern und auswählen

Das Preisdiagramm oder „Vergrößern ↗“ antippen, um die große Ansicht zu öffnen. Im großen Diagramm tippen oder mit gedrückter Maustaste bzw. dem Finger ziehen: Der gelbe Cursor markiert den Beginn des ausgewählten Preisintervalls. Darunter stehen Datum, Beginn/Ende und der von Tibber gelieferte Preis in ct/kWh. Es wird zwischen den Preisintervallen nicht interpoliert. Die Werte verwenden `price_factor` wie die kleine Ansicht. Die Ausgabe zeigt bis zu sechs Nachkommastellen, ohne künstlich auf volle Cent zu runden.

Der Zeitregler unter dem Diagramm lässt sich auch per Tastatur bedienen (Pfeile, Pos1/Ende). „Schließen“ oder Escape beendet die Großansicht. Die Zeitangaben folgen der HA-Zeitzone; der UTC-Versatz unterscheidet doppelte Uhrzeiten bei der Zeitumstellung. Wenn morgen noch keine Preise geliefert wurden, bleibt die Ansicht auf heute begrenzt. Bei Abruffehlern werden vorhandene letzte Daten mit einem Hinweis angezeigt.

Die Auswahl dient nur der Anzeige und löst keine Gerätesteuerung aus. Bei im geführten Zugriff deaktivierter Berührung am iPad kann auch diese Ansicht nicht geöffnet oder bedient werden.

## Batteriereiter

Im Rohkonfigurationseditor des bestehenden Dashboards den Eintrag **Batterie**
aus dem [YAML-Beispiel](../dashboard/dashboard.example.yaml) als dritten Eintrag
unter `views:` ergänzen. Beide Karten verwenden die vorhandene
EcoFlow-V3-Installation. Das Diagramm ist in der Home-Dashboard-Ressource enthalten.

- In der Markdown-Karte die Beispiel-ID in `{% set entity = '…' %}` durch den
  eigenen EcoFlow-V3-Sensor für die Stromkostenersparnis ersetzen.
- Im Diagramm die eigenen Sensoren für `soc_entity` (Ladezustand),
  `price_entity` (aktueller Preis), `status_entity` (Speicherphasen und V3-Plan)
  und `prices_entity` (bekannte zukünftige Preise) zuordnen. `price_factor: 100`
  wandelt den aufgezeichneten Preis von €/kWh in ct/kWh um. Liefert der Sensor
  bereits ct/kWh, gilt `price_factor: 1`.
- Die übrigen Zuordnungen ergänzen Hauslast, Netzleistung und Profilrückblick.
  Ihre Optionsnamen entsprechen denen der EcoFlow-V3-Verlaufskarte. Einträge
  für nicht vorhandene Entitäten können entfallen. Die Verlaufsdaten stammen
  aus dem Home-Assistant-Recorder.

Der Rückblick lässt sich zwischen 12, 24 und 48 Stunden umschalten. Tippen oder
Überfahren zeigt Werte und Speicherphase am gewählten Zeitpunkt. Die aktuelle
Speicherphase steht farbig oben rechts im Diagramm. Bei fehlendem oder
veraltetem Status steht dort „Unbekannt“.

## Radar

Standardmäßig gelten:

```yaml
radar:
  type: custom:weather-radar-card
  height: 100%
  data_source: DWD
  past_minutes: 60
  forecast_minutes: 60
  forecast_refresh_minutes: 15
  zoom_level: 8
```

Der Block kann entfallen oder nur gezielt geänderte Werte enthalten. Es werden keine festen Koordinaten mitgeliefert. Die installierte Weather Radar Card verwendet die lokale HA-Konfiguration. Der eingebettete Radarbereich ist nicht per Touch bedienbar. Eine Radarfortschreibung ist eine Kurzfristprognose, keine sichere Vorhersage neu entstehender Schauer.

### Regenradar und Wolken

Regenradar zeigt Niederschlag; auch eine geschlossene Wolkendecke kann auf einem Regenradar leer erscheinen. Für Wolken wäre eine zusätzliche, zeitgestempelte Satellitenebene (beobachtete Bewölkung) oder eine Modell-Ebene (vorhergesagte Bewölkung) nötig.

Die aktuell dokumentierten Optionen der eingebetteten [Weather Radar Card](https://github.com/jpettitt/weather-radar-card/blob/main/docs/configuration.md) und ihre [zusätzlichen Ebenen](https://github.com/jpettitt/weather-radar-card/blob/main/docs/overlays.md) enthalten keine Wolkenebene. Ein Satelliten-Kartenhintergrund zeigt die Erdoberfläche und ist kein aktuelles Wolkenbild. Ein erfundener YAML-Schalter wie `show_clouds` kann das deshalb nicht aktivieren.

Eine Erweiterung ist technisch möglich: Eine Kartenkomponente müsste eine geeignete Satelliten-/Bewölkungsquelle als transparente Ebene unterstützen. Diese wird über die geografische Karte und unter den Regen gelegt, mit auswählbarer Deckkraft, Zeitstempel und Quellenangabe. Für eine gemeinsame Animation müssen Regen- und Wolkenbilder zeitlich zusammenpassen; eine Regen-Kurzfristprognose liefert keine Wolkenprognose. Außerdem müssen Abdeckung, Browserzugriff (CORS), Nutzungsrechte und gegebenenfalls API-Zugang der Quelle passen. Vorhandene `radar`-Optionen reichen Einstellungen an die eingebettete Karte durch, erweitern aber deren unterstützte Datenquellen nicht.

Diese Version ergänzt keine Wolkendatenquelle und keine zusätzlichen externen Anfragen. Die Regenradar-Konfiguration bleibt verwendbar. Eine Wolkenanzeige benötigt eine Erweiterung oder einen Austausch der eingebetteten Karte mit einer dafür geeigneten Datenquelle.

## Wetter und Kalender

`weather.get_forecasts` wird getrennt für Stunden- und Tagesvorhersage verwendet. Nicht jede Integration unterstützt beide Arten. `calendar.get_events` fragt nur die lokal angegebenen Kalender ab. Anzeige: heute und morgen einschließlich ganztägiger Termine. Seit V2.4.1 ist die Kalenderkachel höher und zeigt bis zu vier Termine gleichzeitig. Tag/Uhrzeit und Titel stehen kompakt nebeneinander. Bei mehr als vier Einträgen wechselt sie alle 15 Sekunden zur nächsten Seite und zeigt die Seitennummer. Lange Titel werden gekürzt; der vollständige Text steht zusätzlich im Titelattribut. Tagesgrenzen folgen der HA-Zeitzone.

Termintitel können persönliche Angaben enthalten und sind auf dem Display sichtbar. Die Karte schreibt sie weder in GitHub noch in eine mitgelieferte Konfigurationsdatei.
