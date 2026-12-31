[English](../en/crash-relay.md) · [Français](../fr/crash-relay.md) · [Español](../es/crash-relay.md) · [Português (Brasil)](../pt-BR/crash-relay.md) · [Deutsch](crash-relay.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="relais-de-plantages--signalement-sans-compte-github"></a>

# Relais von Abstürzen: Bericht ohne Konto GitHub

Code: [`services/crash-relay/`](../../services/crash-relay/).

<a id="hébergement-retenu--cloudflare-workers-free"></a>

## Unterkunft: Cloudflare Workers Free

Das bevorzugte Relais ist jetzt in [`services/crash-relay/cloudflare/`](../../services/crash-relay/cloudflare/)Es verwendet eine kostenlose HTTPS-Subdomain `galeata-crashes.<compte>.workers.dev` Kein gekaufter Server oder Domain ist erforderlich. Halten Sie das Konto auf **Workers Free** Free Worker und Sustainable Object-Quoten blockieren Operationen über Grenzen hinaus. Abonnieren Sie keinen kostenpflichtigen Plan für diesen Service.

Der Worker verwendet das gleiche Validator- und Ticketformat wie das Node-Relay. Ein langlebiges Objekt mit Storage **SQLite** hält bis zu 10.000 Signaturen ohne Ablauf, auch nach dem Neustart, und begrenzt insgesamt Schreibversuche GitHub (Kreationen und Meter) für **25 pro Tag UTC**Fehler eingeschlossen. Ein erreichtes Speicherlimit lehnt neue Signaturen mit 429 ab, ohne bestehende Gruppen zu löschen. Zusätzliche Anfragen erhalten 429 und bleiben auf der Post für eine zukünftige Lieferung. Bereits übermittelte Unterschriften erhalten 204 ohne neue Tickets. Der Speicher enthält nur Signaturen, Ausgabenummern, zufällige Identifikatoren von Berichten, Anweisungen und Zählern; vollständige Berichte werden direkt an GitHub.

Eine Cloudblare-Beschränkung von fünf Abfragen pro Minute und IP schützt den Eingang (ca. Meter pro Präsenzpunkt). Die IP wird nicht dem Bericht hinzugefügt oder vom Relaiscode gespeichert. Die Leichen sind auf 32 Kio begrenzt. Die Anwendbarkeit des Arbeitnehmers ist deaktiviert. Eine erreichte Quote führt niemals zu einer falschen Versandbestätigung.

<a id="ce-qui-remonte-rapports-schéma-3"></a>

### Was geht nach oben (Zeitplanberichte 3)

- **Panische Rust** Kategorie, Datei und Zeile GaleataBatterie begrenzt auf Symbole Galeata.
- **Fatales Signal** (`SIGSEGV`, `SIGABRT`, `SIGBUS`, `SIGILL`, `SIGFPE`, `SIGQUIT`) : von einem sicheren Signalmanager aufgezeichnet, dann wird das ursprüngliche Verhalten wieder aufgenommen.
- **WebKit Display Crash** : Der Webprozess stirbt, während das Fenster überlebt (weiße Seite). Der Bericht geht sofort, ohne auf die Wiederbelebung zu warten.
- **nativer GTK/GLib-Fehler** : bei der Wiederbelebung wird das Systemjournal des toten Prozesses erneut gelesen (`journalctl --user _PID=…`, begrenzt auf 200 Linien und 3 s. Nur Identifikatoren werden beibehalten: Domain ()`Gtk`), Ebene, C-Datei und Zeile, Funktion, Bibliotheksnamen (`libpixbufloader-svg.so`) und Indizes (`missing_library`, `gtk_assertion`, `x_io_error`.... Keine grobe Botschaft oder Weg.
- Ein Urteil beantragt ()`SIGTERM`, `SIGHUP`, `SIGINT` : Abschaltung, `kill`Strg + C **nicht** ein Crash: es wird lokal vermerkt ()`local-*.json`und niemals übertragen.

Schema-2-Berichte bleiben mit den gleichen Gruppierungssignaturen akzeptiert.

<a id="vérifications-locales-sans-compte-cloudflare"></a>

### Lokale Überprüfungen ohne Cloudflare-Konto

```sh
npm ci --prefix services/crash-relay/cloudflare
npm test --prefix services/crash-relay/cloudflare
```

Der Test kompiliert mit Wrangler Pinned und verwendet dann die reale Laufzeit `workerd` Über Miniflare. LAPI GitHub simuliert wird: Validierung, Ablehnung von zu großen Stellen, Ausfälle/Wiederaufnahme, Deduplizierung nach Neustart, Wettbewerb, Limit pro Kunde und tägliche Obergrenze. Es wird kein echtes Ticket erstellt.

<a id="activation-dans-ton-compte"></a>

### Aktivierung in Ihrem Konto

1. Erstellen oder Verwenden eines Kontos **Cloudflare Workers Free** Wählen Sie Ihre Subdomain `workers.dev`.
2. Erlauben Sie den Einsatz von a token Cloudflare ist auf Worker und Durable Objects im Konto beschränkt. Bleiben token im system keyring und stellen Sie es vorübergehend Wrangler über `CLOUDFLARE_API_TOKEN`mit `CLOUDFLARE_ACCOUNT_ID`Erstellen Sie keine Datei von token lokal, `.env` oder `.dev.vars` Klar. Keine token für die oben genannten lokalen Kontrollen erforderlich ist.
3. Start `npm run deploy --prefix services/crash-relay/cloudflare`Die Konfiguration erzeugt nur den Worker, seinen Limiter und das Durable Object. SQLite im kostenlosen Angebot verfügbar.
4. Im Cloudflare-Dashboard fügen Sie die Variable hinzu **Geheimnis** `GITHUB_TOKEN` (verschlüsselt), mit Issues: Write permission on `OlivierLB/Galeata` Nur. `GITHUB_REPOSITORY` ist bereits ohne Geheimnis konfiguriert. Bis zum tokenDas Relais antwortet 503.
5. Überprüfung `/health` (Gegenwartskonfiguration), dann `/ready` : Lesen GitHub authentifiziert ohne Ticketerstellung, Ergebnis zwischengespeichert 15 Minuten im Dauerhaltbaren Objekt. 1 token widerrufen oder in weniger als 14 Tagen abläuft, ergibt 503. Das gesetz, das schriftlich ausgestellt wurde, wird durch diese lesung nicht bewiesen; validieren sie es einmal mit einem expliziten testticket. Wenn GitHub liefert nicht den Ablauf Header, informieren `GITHUB_TOKEN_EXPIRES_AT` (ISO-Datum) in Cloudflare Variablen. Ohne ein verfügbares Datum wird nur die aktuelle Gültigkeit geprüft.
6. Speicheradresse `https://galeata-crashes.<compte>.workers.dev/crashes` im Geheimen GitHub `GALEATA_CRASH_ENDPOINT` (Freigaben) und **variabel** Aktionen mit dem gleichen Namen: `scripts/install-local.sh` Das Bett mit `gh` für lokale Zusammenstellungen, ohne in Quellen zu schreiben. Es bleibt von der Compiler-Umgebungsvariablen überlastbar. Client nutzt User Agent Galeata explizit für automatisierte Kunden auf `workers.dev`.

Die Bereitstellung wird von der lokalen Kompilierung nicht aktiviert. Es erfordert Ihr Konto und Geheimhaltung GitHub Cloudflare Seite. Antwort GitHub verloren nach dem Erstellen eines Tickets kann ausnahmsweise ein Duplikat bei der Wiederherstellung erzeugen; Das Erstellungsprotokoll ist nicht unbedingt ideal.

Referenzen: [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/), [SQLite Dauerhafte freie Objekte](https://developers.cloudflare.com/durable-objects/platform/pricing/), [address workers.dev und User-Agent](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).

<a id="exploitation-automatisée-sans-abonnement-supplémentaire"></a>

## Automatisierter Betrieb ohne zusätzliches Abonnement

Die repository Public nutzt Standard-Linux-Läufer GitHub Aktien und Cloudflare-Konto **Workers Free** vorhanden. Aktivieren Sie nicht Workers Paid, Paid Runner oder Paid Product. Freie Limits bleiben gültig.

In GitHub → Einstellungen → Geheimnisse und Variablen → Aktionen, konfigurieren :

- `GALEATA_CRASH_ENDPOINT` HTTPS-Adresse endet mit `/crashes`, an die Release-Compilation übertragen (es hat Vorrang vor der Standardadresse). Eine Tag-Publikation schlägt fehl, wenn sie fehlt.
- `CLOUDFLARE_ACCOUNT_ID` : nur Angabe des Bereitstellungskontos.
- `CLOUDFLARE_API_TOKEN` : token Dem Konto gewidmet, Rechte Workers Scripts Edit und Account Settings Read. Beschränken Sie es auf dieses Konto und geben Sie ihm einen Ablauf. Verwenden Sie keinen globalen Schlüssel wieder oder übertragen Sie token in einem Gespräch.

Diese Werte werden nicht in den verfolgten Dateien gespeichert. Die Adresse des Relais wird zwangsläufig in der verteilten Binärdatei sichtbar. `GITHUB_TOKEN` bleibt ausschließlich in den Geheimnissen des Workers; der Bereitstellungs-Workflow ersetzt ihn nicht.

Workflow `Crash relay` testet PRs ohne Geheimnisse und stellt dann Änderungen am Relais bereit `main` Erst nach seinen Tests. Ein manueller Start seit `main` eine Umschichtung ermöglicht. Tägliche Kontrollanrufe `/ready` und scheitert bei Nichtverfügbarkeit, token oder kurz vor dem Ablauf. Persönliche Benachrichtigungen ermöglichen GitHub Maßnahmen zur Entgegennahme von Fehlern: GitHub → Einstellungen → Benachrichtigungen → Aktionen. Die geplante Ausführung ist abhängig von GitHub Sie können nach langer Inaktivität von repository öffentlich.

Ereignisse füttern dasselbe issue, auch geschlossen, ohne automatisch wieder zu öffnen. Ein Alarm sammelt die Aktualisierungen des Zeitintervallzählers mit einer Wiederaufnahme im Falle eines Ausfalls oder eines erreichten Kontingents. Es behält den Text der Ausgabe und ersetzt nur den Meterblock. Diagramm 2 Berichte werden durch ID für 30 Tage dedupliziert (maximal 100.000 Identifikatoren). Alte Berichte ohne ID können ihre Wiederholungen zählen. Das Messgerät zeigt daher die erhaltenen Berichte an, nicht eine garantierte Anzahl von separaten Abstürzen. Im Durable Object wird kein vollständiger Bericht gespeichert.

Während der Migration bleiben die alten Signaturen ohne die Nummer der Ausgabe während ihrer Gültigkeitszeit abgeleitet; ihre issue nicht automatisch importiert wird. Antwort GitHub verloren nach der Erstellung kann ausnahmsweise noch ein Duplikat produzieren.

Referenzen: [Einsatz GitHub Aktionen](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [Arbeitnehmerquoten](https://developers.cloudflare.com/workers/platform/limits/), [Meldungen Maßnahmen](https://docs.github.com/en/account-and-profile/managing-subscriptions-and-notifications-on-github/setting-up-notifications/configuring-notifications).

<a id="rapports-et-détection"></a>

## Meldung und Aufdeckung

Die Anwendung hinterlässt einen Marker nach Prozess und entfernt ihn am normalen Ausgang. Beim nächsten Start werden Marker, deren Prozess verschwunden ist, untersucht. Die angeforderten Stopps, die durch ihr Signal identifiziert werden, bleiben lokal; andere werden zu ausstehenden Berichten. Mehrere aktive Fenster gelten nicht als Abstürze. Ein Verschwinden ohne wiederherstellbares Signal bleibt als abnormale Schließung eingestuft, ohne zu behaupten, die Ursache zu kennen.

Der angereicherte Bericht (Schema 2 und 3) enthält:

- Eine zufällige Kennung in Bezug auf die Version und die commit der Zusammenstellung.
- Linux, Architektur, digitale Kernelversion und Anzeigetyp (Wayland/X11/unbekannt).
- Startdaten und letzter Moment, Sitzungsdauer und RSS-Speicher in Kio.
- Die letzten 32 technischen Ereignisse: autorisierter Transaktionsname, Datum, Dauer, Ergebnis und allgemeiner Fehlercode.
- Für Rust-Panik: Kategorie (Behauptung, Auspackung, Index, Überschreitung oder andere), Quelldatei **von Galeata** über repository, Zeile, Spalte und maximal 32 Rufzeichen Galeata.

Rohe Panikmeldungen, absolute Pfade, Benutzernamen, Maschinennamen, Befehlsargumente, Dateiinhalte und Gespräche sind ausgeschlossen. Die token Ein Starter, der verwendet wird, um wiederverwendete PIDs zu unterscheiden, bleibt nur im lokalen Marker und wird aus dem gesendeten Bericht entfernt.

Alle 15 Sekunden wird eine atomare Momentaufnahme aufgezeichnet, ebenso wie jeder technische Fehler. Panik verursacht sofortige Erfassung. Die Batterie hängt von den Symbolen ab, die im Binärformat verfügbar sind und kann in einer optimierten Version leer sein. Diagramm 3 vervollständigt den Snapshot mit dem Fatal Signal oder den verfügbaren nativen Identifikatoren. Bei einem SIGKILL oder einem Schnitt ohne wiederherstellbare Diagnose ist nur der letzte verfügbare Snapshot wiederherstellbar: Der Bericht behauptet nicht, die genaue Ursache zu kennen. Eine von der Anwendung abgefangene Panik wird auch beim normalen Schließen aufrechterhalten.

Gescheiterte Sendungen stehen für den nächsten Start noch aus (maximal 16 Berichte, 32 Kio verglichen). Die Relaisvalidierung rekonstruiert ein autorisiertes Objekt und lehnt beliebige technische Felder ab. Die alten Mindestverhältnisse bleiben vom Relais akzeptiert.

Nur eine HTTP 204-Antwort vom Relais ermöglicht es dem Client, einen ausstehenden Bericht zu löschen. Lokale Diagnostik unterscheidet `crash.report_sent`, `crash.report_rejected` (HTTP 400 oder 413), `crash.report_deferred` (HTTP 429 oder 5xx) und `crash.report_failed` (Transport oder unerwartete Antwort), ohne die Adresse oder Stelle der Antwort zu notieren. Die Tests vergleichen die zulässigen nativen Operationen mit dem Validator des Relais und übertragen einen repräsentativen WebKit-Bericht zur realen Laufzeit des Workers mit GitHub simuliert. Kontrolle `/ready` Kontrollzugang GitHub ; sie allein bestätigt nicht die Kompatibilität der von der Anmeldung herausgegebenen Berichte.

Entsendung [`services/crash-relay/server.mjs`](../../services/crash-relay/server.mjs) mit Node 24 hinter einem HTTPS-Proxy, der die Rate und Größe von Abfragen begrenzt. Vorsehen `GITHUB_TOKEN_FILE` über den Server-Trunk und `GITHUB_REPOSITORY=OlivierLB/Galeata`. Die token muss das Recht haben, schriftlich darüber ausgestellt nur repositoryEs ist nie in der verteilten Anwendung enthalten. Das Relais konsolidiert Berichte mit der gleichen Version, dem gleichen Build und der gleichen Paniksignatur (Quelle, Linie, Stapel) für eine Stunde. Zwei verschiedene Ursachen der gleichen Version produzieren zwei Tickets. Die Deduplizierung befindet sich im Speicher und geht zurück auf Null, wenn das Relais neu gestartet wird.

Das Default-Relay hört nur auf `127.0.0.1:8787`. `GET /health` gibt 204 zurück, wenn seine Konfiguration vorhanden ist (dies überprüft nicht die Rechte von token am GitHub. Es erfordert kein Konto von Benutzern. Es wird kein tatsächlicher Bericht von den Tests gesendet:API GitHub Es wird simuliert.

<a id="déploiement-préparé"></a>

## Vorbereitung des Einsatzes

Akten [`galeata-crash-relay.service`](../../services/crash-relay/galeata-crash-relay.service) und [`nginx.conf.example`](../../services/crash-relay/nginx.conf.example) von `services/crash-relay/` Bereitstellung einer Basis für einen Linux-Server mit Node 24, nginx und systemd unterstützt `LoadCredentialEncrypted` und `%d` (System 252 oder höher).

1. Kopie `services/crash-relay/server.mjs` und `services/crash-relay/core.mjs` unter `/opt/galeata-crash-relay/`, zugänglich für das Lesen durch den Dienst.
2. Verschlüsseltes Geheimnis in `/etc/credstore.encrypted/galeata-github-token` mit `systemd-creds encrypt --name=github-token - /etc/credstore.encrypted/galeata-github-token`, Bereitstellung der token auf dem Standardeingang des Serverstamms. Setzen Sie es nicht in Shell History oder Shell History repository.
3. Installieren Sie die systemd Einheit, dann laufen `systemctl daemon-reload` und `systemctl enable --now galeata-crash-relay`.
4. Domain- und HTTPS-Zertifikate vom nginx-Modell anpassen und dann überprüfen `nginx -t` vor dem Umladen. Das Modell begrenzt die Durchflussrate und Ganggröße; HTTP-Zugriffe werden nicht protokolliert.
5. Überprüfung `curl --fail http://127.0.0.1:8787/health`, dann konfigurieren Sie die öffentliche Compilation-Adresse unten. Die Erstellung eines ersten eigentlichen Testtickets muss eine explizite Überprüfung der repository gewählt.

Diese Modelle werden nicht automatisch auf der Entwicklungsstation ausgeführt. Hosting, Domain und Server-Trunk müssen bereitgestellt werden, um den Dienst zu aktivieren.

Compilieren der Anwendung mit `GALEATA_CRASH_ENDPOINT=https://votre-service/crashes` definiert in der Rust Compilation-Umgebung. Die Variable muss auch an den Container übertragen werden, wenn die Compilation Docker verwendet. Ohne diese Konfiguration bleiben Berichte lokal; keine Lieferung wird als erfolgreich angekündigt. Das Relais ist vorgesehen, wird aber durch diese Modifikation nicht entfaltet.

Vertrag GitHub : https://docs.github.com/en/rest/issues/issues#create-an-issue

Einsatzreferenzen: [Beglaubigungssystem](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Credentials), [Nginx-Durchflussbegrenzung](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html).
