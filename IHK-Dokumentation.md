# IHK-Projektdokumentation

## 1. Projekttitel
**IT31 Monitoring Dashboard** - KI-gestuetzte Serverraumueberwachung auf Raspberry Pi 4

## 2. Ausgangssituation
Im Schulkontext besteht die Anforderung, einen Serverraum technisch und organisatorisch nachvollziehbar zu ueberwachen.  
Vor Projektstart gab es keine zentrale, visuelle Leitstelle mit:
- klaren Alarmstufen,
- einheitlicher Benutzeranmeldung,
- konkreten Handlungsempfehlungen bei Stoerungen.

Die Ueberwachung sollte mit einem **Raspberry Pi 4** und typischen Sensoren umgesetzt werden.

## 3. Projektziel (Soll-Konzept)
Ziel ist die Entwicklung eines webbasierten Dashboards, das:
- serverraumrelevante Sensordaten zentral darstellt,
- kritische Situationen automatisiert erkennt,
- eine KI-gestuetzte Soforthilfe fuer stoerungsorientiertes Handeln bietet,
- Benutzerverwaltung mit Login unterstuetzt,
- fuer Praesentation und Betrieb im Schulprojekt geeignet ist.

### 3.1 Muss-Ziele
- Login-Funktion mit lokalen Benutzerkonten
- Dashboard in deutscher Sprache
- Anzeige zentraler Sensorwerte (Klima, Sicherheit, Betrieb)
- Analytics-Ansicht mit Diagrammen (Linien-, Donut-, Balken- und Heatmap-Darstellung)
- Warn-/Kritisch-Logik mit Nachtregel
- KI-Handlungsplan mit priorisierten Schritten
- Abarbeitung von Massnahmen (Offen/Erledigt) und Folgeschritt-Logik

### 3.2 Kann-Ziele
- Erweiterte Benutzerverwaltung (Loeschen, Rollen)
- Historische Speicherung in Datenbank
- Externe Alarmierung (E-Mail/Messenger)

## 4. Projektumfeld
- **Projektart:** Schulprojekt (IHK-orientierte Umsetzung)
- **Projektgruppe:** IT31
- **Einsatzort:** Serverraum SR-2.14
- **Zielplattform:** Webbrowser
- **Laufzeitumgebung:** Raspberry Pi 4 (8GB) als Erfassungs-/Gateway-System

## 5. Stakeholder
- Projektgruppe IT31 (Entwicklung/Betrieb)
- Lehrkraefte/Pruefende (Abnahme/Beurteilung)
- Technisch Verantwortliche fuer den Serverraum

## 6. Funktionale Anforderungen
### 6.1 Login und Zugriff
- Startseite, Login-Seite und geschuetztes Dashboard
- Benutzeranlage innerhalb der Einstellungen im Dashboard
- Lokale Speicherung der Benutzerkonten fuer Demonstrationsbetrieb

### 6.2 Sensorik (serverraumrelevant)
- Temperatur
- Luftfeuchte
- CO2
- Rauchsensor
- Zutrittsaktivitaet (Reed-Kontakt)
- Bewegungserkennung (PIR)
- Stromaufnahme
- USV-Restlaufzeit
- Signalstaerke
- Batteriestand

### 6.3 Alarm- und Regelwerk
- Status je Sensor: **OK / Warnung / Kritisch**
- Sensorindividuelle Grenzwerte
- Nachtregel (strengere Schwellwerte fuer Zutritt/Bewegung zwischen 22:00-06:00)

### 6.4 KI-Unterstuetzung
- Risikoeinschaetzung (Niedrig/Mittel/Hoch)
- Priorisierung der kritischsten Sensoren
- Generierung konkreter Sofortmassnahmen
- Schrittweise Abarbeitung mit Erledigt-Status
- Automatischer Wechsel zur naechsten Empfehlung nach Abschluss

## 7. Nicht-funktionale Anforderungen
- Uebersichtliches, modernes UI mit guter Lesbarkeit
- Strukturierter Leitstand-Aufbau mit schmaler Schnellnavigation, linker Hauptnavigation, zentralem Analytics-Bereich und rechter Kontextspalte
- Reaktionsfaehig fuer Standardbildschirme und kleinere Aufloesungen
- Wartbare Codebasis (TypeScript, Komponentenlogik in React)
- Buildbarkeit fuer produktionsnahe Bereitstellung

## 8. Technische Umsetzung
- **Frontend:** React 19 + TypeScript
- **Build/Dev:** Vite
- **Styling:** eigenes CSS (Dark-Cockpit-/Analytics-Layout mit Panel-Grid und Toolbar-Komponenten)
- **Persistenz:** Browser `localStorage` (Benutzerdaten)

### 8.1 Projektstruktur (vereinfacht)
- `src/App.tsx` - Hauptlogik (Views, Sensor-Logik, KI-Plan, Benutzeranlage, Analytics-Widgets)
- `src/index.css` - Dashboard-Layout (Quickbar, Sidebar, Toolbar, Diagramm-Panels)
- `src/assets/logo-oz.webp` - optimiertes Projektlogo
- `start-dashboard.bat` - Standardstart
- `start-dashboard-auto.bat` - Autostart mit Neustartschleife

## 9. Sicherheits- und Datenschutzaspekte
- Im aktuellen Schulprojekt: lokale Speicherung der Konten im Browser (`localStorage`)
- Keine Uebertragung an Fremdsysteme
- Hinweis: fuer produktiven Einsatz ist serverseitige Authentifizierung mit Hashing erforderlich

## 10. Test- und Abnahmekonzept
### 10.1 Durchgefuehrte technische Pruefungen
- Lint-Pruefung ohne Fehler
- Erfolgreicher Produktions-Build (`npm run build`)
- Funktionstest von:
  - Login/Logout
  - Benutzeranlage in Einstellungen
  - Sensorstatuswechsel
  - Analytics-Darstellungen (Line, Donut, Balken, Heatmap) bei Live-Updates
  - Navigations- und Toolbar-Elementen im Leitstand
  - KI-Schrittlogik (Offen/Erledigt -> naechste Empfehlung)

### 10.2 Abnahmekriterien
- Dashboard startet lokal und ist erreichbar
- Anmeldung mit vorhandenem Konto funktioniert
- Kritische Sensorwerte erzeugen sichtbare Warnungen/Meldungen
- KI gibt konkrete Handlungsanweisungen aus

## 11. Betriebs- und Nutzungskonzept
- Lokaler Start ueber:
  - `start-dashboard.bat` (Standard)
  - `start-dashboard-auto.bat` (automatischer Neustart bei Prozessende)
- Browserzugriff ueber `http://127.0.0.1:5173/` oder `http://localhost:5173/`
- Empfehlung: immer dieselbe URL verwenden (lokale Speichertrennung beachten)

## 12. Projektergebnis
Das Projektziel wurde erreicht:
- Ein vollstaendiges, deutschsprachiges Monitoring-Dashboard mit KI-Fokus und analytics-orientiertem Leitstand-Layout wurde umgesetzt.
- Der Aufbau ist auf serverraumrelevante Sensorik ausgerichtet.
- Die Anwendung ist demonstrierbar, erweiterbar und IHK-gerecht dokumentierbar.

## 13. Ausblick
- Anbindung realer Pi-Sensorstreams (z. B. MQTT)
- Rollenmodell (Admin/Viewer)
- Historische Trenddaten mit Datenbank
- Alarmweiterleitung an externe Dienste
