import { useEffect, useMemo, useState, type FormEvent } from 'react'
import logoOz from './assets/logo-oz.webp'

type ViewLayer = 'standard' | 'development'
type SensorStatus = 'ok' | 'warn' | 'error'
type AppView = 'start' | 'login' | 'dashboard'

type UserAccount = {
  username: string
  password: string
}

type Sensor = {
  id: string
  hwId: string
  zone: string
  name: string
  unit: string
  value: number
  core: boolean
  status: SensorStatus
  description: string
  min: number
  max: number
  rawValue?: number
}

const DEMO_KONTEXT = {
  projekt: 'IT31 Monitoring Dashboard',
  team: 'Projektgruppe IT31',
  raum: 'SR-2.14',
  geraet: 'Raspberry Pi 4 (8GB)',
}

const ZEITFILTER = ['Heute', 'Letzte 24 Stunden', 'Letzte 7 Tage', 'Letzter Monat']
const USER_STORAGE_KEY = 'oz-dashboard-users'
const DEFAULT_ADMIN: UserAccount = { username: 'admin', password: 'admin4' }
const MAX_HISTORY_POINTS = 20

const INITIAL_SENSORS: Sensor[] = [
  { id: 'temperature', hwId: 'DHT22-CL-01', zone: 'Rackreihe A', name: 'Temperatur', unit: '°C', value: 22.4, core: true, status: 'ok', description: 'Raumtemperatur im Hauptbereich', min: 18, max: 30 },
  { id: 'humidity', hwId: 'DHT22-CL-01', zone: 'Rackreihe A', name: 'Luftfeuchte', unit: '%', value: 47, core: true, status: 'ok', description: 'Relative Luftfeuchte', min: 25, max: 65 },
  { id: 'co2', hwId: 'MH-Z19B-01', zone: 'Zuluft', name: 'CO2', unit: 'ppm', value: 680, core: true, status: 'ok', description: 'CO2-Wert der Raumluft', min: 350, max: 1200 },
  { id: 'battery', hwId: 'UPS-HAT-01', zone: 'USV', name: 'Batterie', unit: '%', value: 83, core: true, status: 'ok', description: 'Batteriestand der Sensoreinheit', min: 20, max: 100 },
  { id: 'signal', hwId: 'ESP32-BRIDGE-01', zone: 'Gateway', name: 'Signalstaerke', unit: 'dBm', value: -62, core: true, status: 'ok', description: 'Funkverbindung der Sensoreinheit', min: -80, max: -40 },
  { id: 'smoke_density', hwId: 'MQ-2-01', zone: 'Rackreihe B', name: 'Rauchsensor', unit: '%', value: 0, core: true, status: 'ok', description: 'Rauchwert am Sensorpunkt', min: 0, max: 8 },
  { id: 'door_access', hwId: 'REED-DOOR-01', zone: 'Haupteingang', name: 'Zutrittsaktivitaet', unit: 'events/h', value: 1, core: false, status: 'ok', description: 'Reed-Kontakt Oeffnungen pro Stunde', min: 0, max: 6 },
  { id: 'power_draw', hwId: 'PZEM-004T-01', zone: 'Verteiler', name: 'Stromaufnahme', unit: 'W', value: 520, core: true, status: 'ok', description: 'Aktuelle Leistungsaufnahme', min: 220, max: 900 },
  { id: 'ups_runtime', hwId: 'UPS-HAT-01', zone: 'USV', name: 'USV Restlaufzeit', unit: 'min', value: 76, core: true, status: 'ok', description: 'Autonomie bei Stromausfall', min: 20, max: 140 },
  { id: 'motion_events', hwId: 'PIR-HC-SR501-01', zone: 'Raummitte', name: 'Bewegungserkennung', unit: 'events/h', value: 1, core: false, status: 'ok', description: 'PIR-Bewegungsereignisse pro Stunde', min: 0, max: 6 },
]

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function isNachtmodus() {
  const hour = new Date().getHours()
  return hour >= 22 || hour < 6
}

function deriveSensorStatus(sensor: Sensor, value: number): SensorStatus {
  const nacht = isNachtmodus()
  switch (sensor.id) {
    case 'smoke_density':
      if (value >= 3) return 'error'
      if (value >= 1) return 'warn'
      return 'ok'
    case 'ups_runtime':
      if (value < 15) return 'error'
      if (value < 30) return 'warn'
      return 'ok'
    case 'power_draw':
      if (value > 950) return 'error'
      if (value > 850) return 'warn'
      return 'ok'
    case 'door_access':
      if (nacht) {
        if (value > 4) return 'error'
        if (value > 2) return 'warn'
        return 'ok'
      }
      if (value > 10) return 'error'
      if (value > 5) return 'warn'
      return 'ok'
    case 'motion_events':
      if (nacht) {
        if (value > 3) return 'error'
        if (value > 1) return 'warn'
        return 'ok'
      }
      if (value > 6) return 'error'
      if (value > 3) return 'warn'
      return 'ok'
    case 'signal':
      if (value < -85) return 'error'
      if (value < -75) return 'warn'
      return 'ok'
    case 'battery':
      if (value < 15) return 'error'
      if (value < 25) return 'warn'
      return 'ok'
    case 'temperature':
      if (value < 16 || value > 30) return 'error'
      if (value < 18 || value > 27) return 'warn'
      return 'ok'
    case 'humidity':
      if (value < 20 || value > 70) return 'error'
      if (value < 25 || value > 60) return 'warn'
      return 'ok'
    case 'co2':
      if (value > 1500) return 'error'
      if (value > 1000) return 'warn'
      return 'ok'
    default:
      return 'ok'
  }
}

function simulateSensorValue(sensor: Sensor) {
  switch (sensor.id) {
    case 'smoke_density':
      return Math.random() < 0.02 ? Number((Math.random() * 3 + 0.4).toFixed(1)) : Number((Math.random() * 0.5).toFixed(1))
    case 'door_access':
    case 'motion_events':
      return Math.round(clamp(sensor.value + (Math.random() - 0.45) * 2.2, sensor.min, sensor.max + 4))
    case 'ups_runtime':
      return Number(clamp(sensor.value + (Math.random() - 0.53) * 4, 8, 140).toFixed(0))
    case 'power_draw':
      return Number(clamp(sensor.value + (Math.random() - 0.45) * 50, 180, 980).toFixed(0))
    case 'signal':
      return Number(clamp(sensor.value + (Math.random() - 0.5) * 6, -92, -42).toFixed(0))
    default: {
      const variation = (Math.random() - 0.5) * (sensor.max - sensor.min) * 0.04
      return clamp(sensor.value + variation, sensor.min - 5, sensor.max + 5)
    }
  }
}

function createUpdatedSensors(current: Sensor[]) {
  return current.map((sensor) => {
    const nextValue = simulateSensorValue(sensor)
    return {
      ...sensor,
      value: Number(nextValue.toFixed(sensor.unit === 'ppm' ? 0 : 1)),
      rawValue: Number((nextValue + (Math.random() - 0.5) * 0.25).toFixed(3)),
      status: deriveSensorStatus(sensor, nextValue),
    }
  })
}

function formatValue(sensor: Sensor) {
  if (sensor.unit === 'ppm' || sensor.unit === '%' || sensor.unit === 'W' || sensor.unit === 'min') {
    return Math.round(sensor.value).toString()
  }
  return sensor.value.toFixed(1)
}

function buildLineChartPath(values: number[], width = 640, height = 220, padding = 14) {
  if (values.length === 0) return ''
  if (values.length === 1) {
    const y = height / 2
    return `M ${padding} ${y} L ${width - padding} ${y}`
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = Math.max(max - min, 1)
  const drawableWidth = width - padding * 2
  const drawableHeight = height - padding * 2

  return values
    .map((value, index) => {
      const x = padding + (index / (values.length - 1)) * drawableWidth
      const y = height - padding - ((value - min) / range) * drawableHeight
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join(' ')
}

function statusLabel(status: SensorStatus) {
  if (status === 'ok') return 'OK'
  if (status === 'warn') return 'Warnung'
  return 'Kritisch'
}

function statusClass(status: SensorStatus) {
  if (status === 'error') return 'kritisch'
  if (status === 'warn') return 'warnung'
  return 'ok'
}

function sensorPrioritaet(sensor: Sensor) {
  const statusWert = sensor.status === 'error' ? 3 : sensor.status === 'warn' ? 2 : 1
  const range = sensor.max - sensor.min || 1
  const delta = Math.abs(sensor.value - (sensor.min + range / 2)) / range
  return statusWert * 10 + delta
}

function kiMassnahmeFuerSensor(sensorId: string) {
  switch (sensorId) {
    case 'smoke_density':
      return 'Rauchquelle und Luftstrom im Rackbereich direkt kontrollieren.'
    case 'ups_runtime':
      return 'USV-Last reduzieren und geordnetes Failover vorbereiten.'
    case 'power_draw':
      return 'Nicht-kritische Lasten priorisiert abschalten.'
    case 'door_access':
      return 'Zutrittsprotokoll gegenpruefen und Oeffnung verifizieren.'
    case 'motion_events':
      return 'PIR-Meldung mit Kamera oder Sichtkontrolle bestaetigen.'
    case 'temperature':
      return 'Kuehlung und Luftstrom pruefen, Hotspots abbauen.'
    case 'humidity':
      return 'Luftfeuchte-Regelung nachjustieren.'
    case 'co2':
      return 'Frischluftzufuhr kurzzeitig erhoehen.'
    default:
      return 'Sensorwert erneut pruefen und bei Persistenz eskalieren.'
  }
}

function kiEinsatzplan(sensor: Sensor | undefined, nachtmodus: boolean) {
  if (!sensor || sensor.status === 'ok') {
    return {
      sensorId: undefined as string | undefined,
      prioritaet: 'Niedrig',
      zeitfenster: 'Heute im Verlauf',
      titel: 'Kein akuter Eingriff noetig',
      schritte: [
        'Regelmaessige Sichtkontrolle nach Plan fortsetzen.',
        'Messwerte in 30 Minuten erneut verifizieren.',
      ],
      eskalation: 'Bei neuer Warnung automatisch auf Prioritaet Mittel wechseln.',
    }
  }

  const kritisch = sensor.status === 'error'
  const zeitfenster = kritisch ? 'Sofort (0-2 min)' : 'Kurzfristig (5-10 min)'
  const prioritaet = kritisch ? 'Hoch' : 'Mittel'
  const nachtText = nachtmodus ? ' (Nachtregel aktiv)' : ''

  return {
    sensorId: sensor.id,
    prioritaet,
    zeitfenster,
    titel: `Handlungsplan fuer ${sensor.name}${nachtText}`,
    schritte: [
      kiMassnahmeFuerSensor(sensor.id),
      'Messwert nach 2 Minuten erneut bestaetigen.',
      'Betriebsprotokoll mit Zeitstempel dokumentieren.',
    ],
    eskalation: kritisch
      ? 'Wenn keine Besserung innerhalb von 5 Minuten, Betriebsverantwortliche alarmieren.'
      : 'Bei weiterer Verschlechterung auf Prioritaet Hoch wechseln.',
  }
}

function App() {
  const [view, setView] = useState<AppView>('start')
  const [nutzername, setNutzername] = useState<string>('')
  const [loginNameInput, setLoginNameInput] = useState<string>('')
  const [loginPassInput, setLoginPassInput] = useState<string>('')
  const [registerNameInput, setRegisterNameInput] = useState<string>('')
  const [registerPassInput, setRegisterPassInput] = useState<string>('')
  const [registerPassRepeatInput, setRegisterPassRepeatInput] = useState<string>('')
  const [konten, setKonten] = useState<UserAccount[]>([])
  const [loginFehler, setLoginFehler] = useState<string>('')
  const [einstellungenFehler, setEinstellungenFehler] = useState<string>('')
  const [einstellungenInfo, setEinstellungenInfo] = useState<string>('')
  const [layer, setLayer] = useState<ViewLayer>('standard')
  const [sensors, setSensors] = useState<Sensor[]>(INITIAL_SENSORS)
  const [lastSync, setLastSync] = useState<string>(new Date().toLocaleTimeString('de-DE'))
  const [zeitfilter, setZeitfilter] = useState<string>(ZEITFILTER[0])
  const [erledigteSchritte, setErledigteSchritte] = useState<number[]>([])
  const [quittierteSensoren, setQuittierteSensoren] = useState<string[]>([])
  const [verlauf, setVerlauf] = useState<Record<string, number[]>>(() =>
    Object.fromEntries(INITIAL_SENSORS.map((sensor) => [sensor.id, [sensor.value]])),
  )

  useEffect(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY)
      if (!raw) {
        setKonten([DEFAULT_ADMIN])
        return
      }
      const parsed = JSON.parse(raw) as UserAccount[]
      if (Array.isArray(parsed)) {
        const withAdmin =
          parsed.some((konto) => konto.username.toLowerCase() === DEFAULT_ADMIN.username)
            ? parsed
            : [...parsed, DEFAULT_ADMIN]
        setKonten(withAdmin)
      }
    } catch {
      setKonten([DEFAULT_ADMIN])
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(konten))
  }, [konten])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSensors((current) => {
        const next = createUpdatedSensors(current)
        setVerlauf((vorher) => {
          const updated = { ...vorher }
          next.forEach((sensor) => {
            const serie = [...(vorher[sensor.id] ?? []), sensor.value]
            updated[sensor.id] = serie.slice(-MAX_HISTORY_POINTS)
          })
          return updated
        })
        return next
      })
      setLastSync(new Date().toLocaleTimeString('de-DE'))
    }, 4000)
    return () => window.clearInterval(timer)
  }, [])

  const sichtbareSensoren = layer === 'standard' ? sensors.filter((sensor) => sensor.core) : sensors
  const warnungen = sichtbareSensoren.filter((sensor) => sensor.status === 'warn')
  const kritisch = sichtbareSensoren.filter((sensor) => sensor.status === 'error')
  const ok = sichtbareSensoren.filter((sensor) => sensor.status === 'ok')
  const nachtmodus = isNachtmodus()
  const gesundheitsScore = Math.round((ok.length * 100 + warnungen.length * 60 + kritisch.length * 20) / sichtbareSensoren.length)

  const byId = (id: string) => sensors.find((sensor) => sensor.id === id)
  const klima = [byId('temperature'), byId('humidity'), byId('co2')].filter(Boolean) as Sensor[]
  const sicherheit = [byId('smoke_density'), byId('motion_events'), byId('door_access')].filter(Boolean) as Sensor[]
  const betrieb = [byId('power_draw'), byId('ups_runtime'), byId('battery'), byId('signal')].filter(Boolean) as Sensor[]
  const aktuelleTemperatur = byId('temperature')
  const temperaturVerlauf = verlauf.temperature ?? (aktuelleTemperatur ? [aktuelleTemperatur.value] : [])
  const hauptTrend = temperaturVerlauf.slice(-18)
  const hauptTrendPfad = buildLineChartPath(hauptTrend, 640, 220, 14)
  const hauptTrendMin = hauptTrend.length > 0 ? Math.min(...hauptTrend) : 0
  const hauptTrendMax = hauptTrend.length > 0 ? Math.max(...hauptTrend) : 0

  const verteilungsDaten = [...sichtbareSensoren]
    .sort((a, b) => sensorPrioritaet(b) - sensorPrioritaet(a))
    .slice(0, 6)
    .map((sensor, index) => ({
      id: sensor.id,
      name: sensor.name,
      value: Math.max(6, Math.round(sensorPrioritaet(sensor) * 6)),
      color: ['#82d9d1', '#7cc2ff', '#9ce66a', '#6cd5ff', '#a4f0e7', '#5f8ef6'][index % 6],
    }))
  const verteilungGesamt = verteilungsDaten.reduce((sum, item) => sum + item.value, 0)

  const belastungNachBereich = [
    { label: 'Klima', wert: klima.reduce((sum, sensor) => sum + sensorPrioritaet(sensor), 0) },
    { label: 'Sicherheit', wert: sicherheit.reduce((sum, sensor) => sum + sensorPrioritaet(sensor), 0) },
    { label: 'Betrieb', wert: betrieb.reduce((sum, sensor) => sum + sensorPrioritaet(sensor), 0) },
    { label: 'Warnungen', wert: warnungen.length * 10 + kritisch.length * 16 + 4 },
  ]
  const maxBereich = Math.max(...belastungNachBereich.map((item) => item.wert), 1)

  const ursachenAnalyse = [...sichtbareSensoren]
    .sort((a, b) => sensorPrioritaet(b) - sensorPrioritaet(a))
    .slice(0, 5)
    .map((sensor) => ({
      label: sensor.name,
      wert: Math.max(8, Math.round(sensorPrioritaet(sensor) * 7)),
      status: sensor.status,
    }))
  const maxUrsache = Math.max(...ursachenAnalyse.map((item) => item.wert), 1)

  const heatmapWerte = Array.from({ length: 35 }, (_, index) => {
    const temp = temperaturVerlauf[temperaturVerlauf.length - 1 - (index % Math.max(temperaturVerlauf.length, 1))]
      ?? aktuelleTemperatur?.value
      ?? 22
    const smokeHistory = verlauf.smoke_density ?? [0]
    const smoke = smokeHistory[smokeHistory.length - 1 - (index % Math.max(smokeHistory.length, 1))] ?? 0
    const motionHistory = verlauf.motion_events ?? [0]
    const motion = motionHistory[motionHistory.length - 1 - (index % Math.max(motionHistory.length, 1))] ?? 0

    const score = Math.round(100 - Math.abs(temp - 22) * 9 - smoke * 16 - motion * 5)
    return Math.max(5, Math.min(100, score))
  }).reverse()

  const kiAnalyse = useMemo(() => {
    const priorisiert = [...sichtbareSensoren].sort((a, b) => sensorPrioritaet(b) - sensorPrioritaet(a)).slice(0, 4)
    const risikostufe = kritisch.length > 0 ? 'Hoch' : warnungen.length > 0 ? 'Mittel' : 'Niedrig'
    const score = Math.max(5, Math.round((ok.length * 100 + warnungen.length * 55 + kritisch.length * 20) / sichtbareSensoren.length))
    const massnahmen = priorisiert.filter((sensor) => sensor.status !== 'ok').map((sensor) => `${sensor.name}: ${kiMassnahmeFuerSensor(sensor.id)}`)
    return {
      risikostufe,
      score,
      priorisiert,
      massnahmen: massnahmen.length > 0 ? massnahmen : ['Alle Kernsysteme laufen stabil. Praeventive Sichtkontrolle fortsetzen.'],
    }
  }, [sichtbareSensoren, kritisch.length, warnungen.length, ok.length])

  const kiJetztTun = useMemo(() => {
    const kandidat =
      kiAnalyse.priorisiert.find((sensor) => sensor.status !== 'ok' && !quittierteSensoren.includes(sensor.id)) ??
      kiAnalyse.priorisiert.find((sensor) => sensor.status !== 'ok')
    return kiEinsatzplan(kandidat, nachtmodus)
  }, [kiAnalyse.priorisiert, nachtmodus, quittierteSensoren])

  const planKey = `${kiJetztTun.sensorId ?? 'none'}-${kiJetztTun.titel}`
  const alleSchritteErledigt = kiJetztTun.schritte.length > 0 && erledigteSchritte.length === kiJetztTun.schritte.length

  useEffect(() => {
    setErledigteSchritte([])
  }, [planKey])

  useEffect(() => {
    setQuittierteSensoren((vorher) =>
      vorher.filter((id) => {
        const sensor = sichtbareSensoren.find((item) => item.id === id)
        return sensor ? sensor.status !== 'ok' : false
      }),
    )
  }, [sichtbareSensoren])

  function toggleSchritt(index: number) {
    setErledigteSchritte((vorher) =>
      vorher.includes(index) ? vorher.filter((i) => i !== index) : [...vorher, index],
    )
  }

  function naechsteKiAktion() {
    if (!alleSchritteErledigt || !kiJetztTun.sensorId) return
    setQuittierteSensoren((vorher) =>
      vorher.includes(kiJetztTun.sensorId as string) ? vorher : [...vorher, kiJetztTun.sensorId as string],
    )
    setErledigteSchritte([])
  }

  const risikenRechts = [...sichtbareSensoren].sort((a, b) => sensorPrioritaet(b) - sensorPrioritaet(a)).slice(0, 6)

  function loginAbsenden(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const usernameInput = loginNameInput.trim()
    const passwordInput = loginPassInput.trim()

    if (!usernameInput || !passwordInput) {
      setLoginFehler('Bitte Benutzername und Passwort eingeben.')
      return
    }

    const kontenMitFallback =
      konten.length > 0
        ? konten
        : [DEFAULT_ADMIN]

    const gefunden = kontenMitFallback.find(
      (konto) =>
        konto.username.toLowerCase() === usernameInput.toLowerCase() &&
        konto.password === passwordInput,
    )

    if (!gefunden) {
      setLoginFehler(
        'Login fehlgeschlagen. Nutze notfalls admin / admin4. Hinweis: Login-Daten sind URL-gebunden (localhost und 127.0.0.1 getrennt).',
      )
      return
    }
    setNutzername(gefunden.username)
    setLoginFehler('')
    setView('dashboard')
  }

  function registerAbsenden(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const username = registerNameInput.trim()
    if (!username || registerPassInput.length < 4) {
      setEinstellungenInfo('')
      setEinstellungenFehler('Benutzername angeben und Passwort mit mindestens 4 Zeichen setzen.')
      return
    }
    if (registerPassInput !== registerPassRepeatInput) {
      setEinstellungenInfo('')
      setEinstellungenFehler('Passwoerter stimmen nicht ueberein.')
      return
    }
    const bereitsVorhanden = konten.some((konto) => konto.username.toLowerCase() === username.toLowerCase())
    if (bereitsVorhanden) {
      setEinstellungenInfo('')
      setEinstellungenFehler('Benutzername existiert bereits.')
      return
    }

    const neueKonten = [...konten, { username, password: registerPassInput }]
    setKonten(neueKonten)
    setEinstellungenFehler('')
    setEinstellungenInfo(`Benutzer "${username}" wurde erfolgreich angelegt.`)
    setRegisterNameInput('')
    setRegisterPassInput('')
    setRegisterPassRepeatInput('')
  }

  if (view === 'start') {
    return (
      <main className="entry-screen">
        <section className="entry-card">
          <img src={logoOz} alt="Projektlogo" className="entry-logo" />
          <p className="entry-kicker">Willkommen</p>
          <h1>IT31 Monitoring Dashboard</h1>
          <p>
            KI-gestuetztes Monitoring fuer Klima, Sicherheit und Betrieb auf Raspberry Pi 4.
          </p>
          <div className="entry-actions">
            <button type="button" className="entry-btn primary" onClick={() => setView('login')}>
              Zum Login
            </button>
          </div>
        </section>
      </main>
    )
  }

  if (view === 'login') {
    return (
      <main className="entry-screen">
        <section className="entry-card login">
          <p className="entry-kicker">Anmeldung</p>
          <h1>Dashboard Login</h1>
          <p>Bitte mit deinem Konto anmelden. Notfall-Zugang: admin / admin4</p>
          <form className="login-form" onSubmit={loginAbsenden}>
            <label>
              Benutzername
              <input
                value={loginNameInput}
                onChange={(event) => setLoginNameInput(event.target.value)}
                placeholder="z. B. admin"
              />
            </label>
            <label>
              Passwort
              <input
                type="password"
                value={loginPassInput}
                onChange={(event) => setLoginPassInput(event.target.value)}
                placeholder="Passwort"
              />
            </label>
            {loginFehler && <p className="login-error">{loginFehler}</p>}
            <div className="entry-actions">
              <button type="button" className="entry-btn" onClick={() => setView('start')}>
                Zurueck
              </button>
              <button type="submit" className="entry-btn primary">
                Einloggen
              </button>
            </div>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="cockpit">
      <aside className="quickbar" aria-label="Schnellnavigation">
        <button type="button" className="quick-btn aktiv" title="Uebersicht">▦</button>
        <button type="button" className="quick-btn" title="Benachrichtigungen">◉</button>
        <button type="button" className="quick-btn" title="Nutzer">◌</button>
        <button type="button" className="quick-btn" title="KI">✦</button>
        <button type="button" className="quick-btn" title="Einstellungen">⚙</button>
      </aside>

      <aside className="seite links">
        <div className="brand">
          <img src={logoOz} alt="Projektlogo" className="brand-logo" />
          <strong>DASHBOARD</strong>
          <span>{DEMO_KONTEXT.projekt}</span>
        </div>
        <div className="profil">
          <p className="titel">Betrieb</p>
          <strong>{DEMO_KONTEXT.geraet}</strong>
          <span>{DEMO_KONTEXT.raum}</span>
        </div>
        <nav className="nav">
          <button className="nav-btn aktiv">Leitstand</button>
          <button className="nav-btn">Klima</button>
          <button className="nav-btn">Sicherheit</button>
          <button className="nav-btn">Betrieb</button>
        </nav>
        <div className="filter-box">
          <p>Filterzeitraum</p>
          <select value={zeitfilter} onChange={(event) => setZeitfilter(event.target.value)}>
            {ZEITFILTER.map((eintrag) => (
              <option key={eintrag}>{eintrag}</option>
            ))}
          </select>
        </div>
      </aside>

      <section className="zentrum">
        <header className="topbar">
          <div>
            <h1>IT31 Monitoring Dashboard</h1>
            <p>
              Echtzeitueberwachung mit KI-Unterstuetzung fuer {DEMO_KONTEXT.raum}
              {' '}({DEMO_KONTEXT.team}).
            </p>
            <div className="meta-toolbar">
              <div className="meta-tabs">
                <button type="button" className="meta-tab aktiv">Global</button>
                <button type="button" className="meta-tab">Europa</button>
                <button type="button" className="meta-tab">Asien</button>
              </div>
              <div className="meta-icons" aria-label="Systemstatus">
                <button type="button" className="meta-icon-btn ok" title="System online">DB</button>
                <button type="button" className="meta-icon-btn" title="KI aktiv">AI</button>
                <button type="button" className="meta-icon-btn warn" title="Alarmcenter">
                  AL
                  {(warnungen.length + kritisch.length) > 0 && <em>{warnungen.length + kritisch.length}</em>}
                </button>
                <button type="button" className="meta-icon-btn" title="Benachrichtigungen">NT</button>
              </div>
            </div>
          </div>
          <div className="top-actions">
            <div className="ebenen">
              <button type="button" className={layer === 'standard' ? 'btn aktiv' : 'btn'} onClick={() => setLayer('standard')}>
                Standard
              </button>
              <button type="button" className={layer === 'development' ? 'btn aktiv' : 'btn'} onClick={() => setLayer('development')}>
                Entwicklung
              </button>
            </div>
            <span className="sync">Synchronisiert: {lastSync}</span>
            <div className="session-row">
              <span className="user-chip">Nutzer: {nutzername || 'Gast'}</span>
              <button
                type="button"
                className="logout-btn"
                onClick={() => {
                  setView('start')
                  setLoginNameInput('')
                  setLoginPassInput('')
                  setLoginFehler('')
                  setEinstellungenFehler('')
                  setEinstellungenInfo('')
                }}
              >
                Abmelden
              </button>
            </div>
          </div>
        </header>

        <section className="kpi-zeile">
          <article className="kpi gross">
            <p>Systemzustand</p>
            <strong>{gesundheitsScore}%</strong>
            <span>{gesundheitsScore >= 80 ? 'Stabil' : gesundheitsScore >= 60 ? 'Beobachten' : 'Sofort handeln'}</span>
          </article>
          <article className="kpi">
            <p>Sensoren</p>
            <strong>{sichtbareSensoren.length}</strong>
          </article>
          <article className="kpi">
            <p>Warnungen</p>
            <strong>{warnungen.length}</strong>
          </article>
          <article className="kpi">
            <p>Kritisch</p>
            <strong>{kritisch.length}</strong>
          </article>
        </section>

        <section className="analytics-grid">
          <article className="ana-panel line">
            <div className="ana-head">
              <h2>Echtzeit-Temperaturverlauf</h2>
              <span>letzte {hauptTrend.length * 4} Sekunden</span>
            </div>
            <svg viewBox="0 0 640 220" className="line-chart" aria-hidden="true">
              <path d={hauptTrendPfad} className="line-main" />
            </svg>
            <div className="line-footer">
              <span>Min: {hauptTrendMin.toFixed(1)} °C</span>
              <span>Aktuell: {aktuelleTemperatur ? `${formatValue(aktuelleTemperatur)} °C` : '-'}</span>
              <span>Max: {hauptTrendMax.toFixed(1)} °C</span>
            </div>
          </article>

          <article className="ana-panel donut">
            <div className="ana-head">
              <h2>Risikoverteilung Sensoren</h2>
              <span>Top 6</span>
            </div>
            <div className="donut-wrap">
              <svg viewBox="0 0 220 220" className="donut-chart" aria-hidden="true">
                <circle cx="110" cy="110" r="72" className="donut-base" />
                {(() => {
                  let offset = 0
                  const circumference = 2 * Math.PI * 72
                  return verteilungsDaten.map((item) => {
                    const fraction = item.value / Math.max(verteilungGesamt, 1)
                    const dash = circumference * fraction
                    const circle = (
                      <circle
                        key={item.id}
                        cx="110"
                        cy="110"
                        r="72"
                        className="donut-segment"
                        style={{
                          stroke: item.color,
                          strokeDasharray: `${dash} ${circumference - dash}`,
                          strokeDashoffset: `${-offset}`,
                        }}
                      />
                    )
                    offset += dash
                    return circle
                  })
                })()}
                <text x="110" y="104" textAnchor="middle" className="donut-value">
                  {kiAnalyse.score}%
                </text>
                <text x="110" y="126" textAnchor="middle" className="donut-label">
                  Stabilitaet
                </text>
              </svg>
              <ul className="donut-legend">
                {verteilungsDaten.map((item) => (
                  <li key={`${item.id}-legend`}>
                    <span className="dot" style={{ backgroundColor: item.color }} />
                    <span>{item.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>

          <article className="ana-panel bars">
            <div className="ana-head">
              <h2>Belastung nach Bereich</h2>
              <span>KI-Prioritaet</span>
            </div>
            <div className="bar-list">
              {belastungNachBereich.map((item) => (
                <div key={item.label} className="bar-row">
                  <span>{item.label}</span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(item.wert / maxBereich) * 100}%` }} />
                  </div>
                  <strong>{Math.round(item.wert)}</strong>
                </div>
              ))}
            </div>
          </article>

          <article className="ana-panel heatmap">
            <div className="ana-head">
              <h2>Monitoring-Heatmap</h2>
              <span>5 Wochen Verlauf</span>
            </div>
            <div className="heatmap-grid">
              {heatmapWerte.map((wert, index) => (
                <span
                  key={`hm-${index}`}
                  className={wert > 75 ? 'heat-cell high' : wert > 45 ? 'heat-cell mid' : 'heat-cell low'}
                  title={`Stabilitaet: ${wert}%`}
                />
              ))}
            </div>
          </article>

          <article className="ana-panel reasons">
            <div className="ana-head">
              <h2>Top Ursachen</h2>
              <span>Aktive Treiber</span>
            </div>
            <div className="reason-list">
              {ursachenAnalyse.map((item) => (
                <div key={item.label} className="reason-row">
                  <span>{item.label}</span>
                  <div className="reason-track">
                    <div className={`reason-fill ${statusClass(item.status)}`} style={{ width: `${(item.wert / maxUrsache) * 100}%` }} />
                  </div>
                  <strong>{item.wert}</strong>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="ki-board">
          <article className="ki-kopf">
            <p className="ki-label">KI-Leitstelle</p>
            <h2>Automatische Handlungsempfehlung</h2>
          </article>
          <article className="ki-aktion">
            <div className="ki-aktion-top">
              <span className="chip prioritaet">Prioritaet: {kiJetztTun.prioritaet}</span>
              <span className="chip zeitfenster">{kiJetztTun.zeitfenster}</span>
              <span className="chip modus">{nachtmodus ? 'Nachtmodus aktiv' : 'Tagmodus aktiv'}</span>
            </div>
            <h3>{kiJetztTun.titel}</h3>
            <ul className="schritte">
              {kiJetztTun.schritte.map((schritt, index) => {
                const erledigt = erledigteSchritte.includes(index)
                return (
                  <li key={schritt}>
                    <button type="button" className={erledigt ? 'schritt-btn erledigt' : 'schritt-btn'} onClick={() => toggleSchritt(index)}>
                      {erledigt ? 'Erledigt' : 'Offen'}
                    </button>
                    <span>{schritt}</span>
                  </li>
                )
              })}
            </ul>
            <p className="eskalation">Eskalation: {kiJetztTun.eskalation}</p>
            <button
              type="button"
              className={alleSchritteErledigt ? 'weiter-btn aktiv' : 'weiter-btn'}
              onClick={naechsteKiAktion}
              disabled={!alleSchritteErledigt || !kiJetztTun.sensorId}
            >
              Massnahmen abgeschlossen - naechste KI-Empfehlung
            </button>
          </article>
        </section>

        {layer === 'development' && (
          <section className="entwickler">
            <h2>Entwicklungsdaten</h2>
            <div className="debug-grid">
              {sichtbareSensoren.map((sensor) => (
                <article key={`${sensor.id}-debug`} className="debug-karte">
                  <strong>{sensor.name}</strong>
                  <p>ID: {sensor.id}</p>
                  <p>Hardware-ID: {sensor.hwId}</p>
                  <p>Zone: {sensor.zone}</p>
                  <p>Rohwert: {sensor.rawValue ?? sensor.value}</p>
                  <p>
                    Sollbereich: {sensor.min} - {sensor.max} {sensor.unit}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}
      </section>

      <aside className="seite rechts">
        <article className="panel">
          <h3>Projektkontext</h3>
          <p>Team</p>
          <strong>{DEMO_KONTEXT.team}</strong>
          <p>Raum</p>
          <strong>{DEMO_KONTEXT.raum}</strong>
          <p>Zeitraum</p>
          <strong>{zeitfilter}</strong>
        </article>
        <article className="panel">
          <h3>KI-Kennzahlen</h3>
          <p>Risikostufe</p>
          <strong>{kiAnalyse.risikostufe}</strong>
          <p>Vertrauensscore</p>
          <strong>{kiAnalyse.score}%</strong>
        </article>
        <article className="panel">
          <h3>Top Risiken</h3>
          <ul className="right-list">
            {risikenRechts.map((sensor) => (
              <li key={`${sensor.id}-r`}>
                <span>{sensor.name}</span>
                <em className={`badge ${statusClass(sensor.status)}`}>{statusLabel(sensor.status)}</em>
              </li>
            ))}
          </ul>
        </article>
        <article className="panel">
          <h3>Sensor-IDs (Live)</h3>
          <ul className="right-list text">
            {sichtbareSensoren.slice(0, 6).map((sensor) => (
              <li key={`${sensor.id}-id`}>
                {sensor.hwId} ({sensor.zone})
              </li>
            ))}
          </ul>
        </article>
        <article className="panel">
          <h3>Soforthilfe KI</h3>
          <ul className="right-list text">
            {kiAnalyse.massnahmen.slice(0, 3).map((tipp) => (
              <li key={tipp}>{tipp}</li>
            ))}
          </ul>
        </article>
        <article className="panel">
          <h3>Einstellungen - Benutzer anlegen</h3>
          <form className="settings-form" onSubmit={registerAbsenden}>
            <label>
              Neuer Benutzername
              <input
                value={registerNameInput}
                onChange={(event) => setRegisterNameInput(event.target.value)}
                placeholder="z. B. leitstand01"
              />
            </label>
            <label>
              Passwort
              <input
                type="password"
                value={registerPassInput}
                onChange={(event) => setRegisterPassInput(event.target.value)}
                placeholder="mindestens 4 Zeichen"
              />
            </label>
            <label>
              Passwort wiederholen
              <input
                type="password"
                value={registerPassRepeatInput}
                onChange={(event) => setRegisterPassRepeatInput(event.target.value)}
                placeholder="Passwort wiederholen"
              />
            </label>
            {einstellungenFehler && <p className="settings-error">{einstellungenFehler}</p>}
            {einstellungenInfo && <p className="settings-info">{einstellungenInfo}</p>}
            <button type="submit" className="settings-save">
              Benutzer speichern
            </button>
          </form>
        </article>
      </aside>
    </main>
  )
}

export default App
