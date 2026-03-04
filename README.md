# IT31 Monitoring Dashboard

KI-gestuetztes Dashboard zur Ueberwachung eines Serverraums auf Basis von Raspberry Pi 4 und Sensorsystemen.

## Funktionen
- Startseite, Login und geschuetztes Dashboard
- Benutzeranlage in den Einstellungen
- Sensorbereiche: Klima, Sicherheit, Energie/Betrieb
- Nachtregel fuer Zutritts-/Bewegungslogik
- KI-Leitstelle mit automatischen Sofortmassnahmen
- Schrittweise Abarbeitung von KI-Empfehlungen (Offen/Erledigt)

## Projektstart

### Standard
```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

### Per Startdatei
- `start-dashboard.bat`

### Mit Auto-Neustart
- `start-dashboard-auto.bat`

## Build
```bash
npm run build
```

## Dokumentation (IHK-orientiert)
- Siehe `IHK-Dokumentation.md`
