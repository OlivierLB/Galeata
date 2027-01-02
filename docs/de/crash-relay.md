[English](../en/crash-relay.md) · [Français](../fr/crash-relay.md) · [Español](../es/crash-relay.md) · [Português (Brasil)](../pt-BR/crash-relay.md) · [Deutsch](crash-relay.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="relais-de-plantages--signalement-sans-compte-github"></a>

# Absturz-Relay: Meldungen ohne Konto an GitHub

Code: [`services/crash-relay/`](../../services/crash-relay/).

<a id="hébergement-retenu--cloudflare-workers-free"></a>

## Ausgewähltes Hosting: Cloudflare Workers Free

Das bevorzugte Relais ist jetzt in [`services/crash-relay/cloudflare/`](../../services/crash-relay/cloudflare/)Es verwendet eine kostenlose HTTPS-Subdomain `galeata-crashes.<compte>.workers.dev` Kein gekaufter Server oder Domain ist erforderlich. Halten Sie das Konto auf **Workers Free** ; die kostenlosen Kontingente für Worker und Durable Objects blockieren Vorgänge oberhalb der Limits. Für diesen Dienst darf kein kostenpflichtiger Tarif aktiviert werden.

Der Worker verwendet das gleiche Validator- und Ticketformat wie das Node-Relay. Ein langlebiges Objekt mit Storage **SQLite** speichert dauerhaft bis zu 10.000 Signaturen, auch über Neustarts hinweg, und begrenzt die Anzahl der Schreibversuche ( GitHub (issue Erstellung und Aktualisierung der Zähler) auf **25 pro UTC-Tag**, einschließlich Fehlern. Ist das Speicherlimit erreicht, werden neue Signaturen mit HTTP 429 abgewiesen, ohne vorhandene Gruppen zu löschen. Weitere Anfragen erhalten HTTP 429 und verbleiben bis zu einem späteren Versuch auf dem Gerät. Bereits übermittelte Signaturen erhalten HTTP 204, ohne neues issue. Im Speicher stehen nur Signaturen, Nummern von issues, zufällige Berichtskennungen, Status und Zähler; vollständige Berichte gehen direkt an GitHub.

Ein Cloudflare-Limit von fünf Anfragen pro Minute und IP schützt den Endpunkt (ungefährer Zähler pro Point of Presence). Der Relay-Code fügt IP-Adressen weder den Berichten hinzu noch speichert er sie. Anfragedaten sind auf 32 KiB begrenzt. Die Anwendungsbeobachtung des Workers ist deaktiviert. Eine Kontingentüberschreitung führt niemals zu einer falschen Zustellbestätigung.

<a id="ce-qui-remonte-rapports-schéma-3"></a>

### Übermittelte Daten (Schema 3)

- **Rust-Panik** : Kategorie, Datei und Zeile in Galeata, mit einem Aufrufstapel, der auf Symbole in Galeata.
- **Fatales Signal** (`SIGSEGV`, `SIGABRT`, `SIGBUS`, `SIGILL`, `SIGFPE`, `SIGQUIT`): von einem sicheren Signalhandler erfasst; anschließend wird das ursprüngliche Verhalten fortgesetzt.
- **WebKit-Anzeigeabsturz** : Der Webprozess endet, das Fenster bleibt erhalten (leere Seite). Der Bericht wird sofort gesendet, ohne auf einen Neustart zu warten.
- **Nativer GTK-/GLib-Fehler** : Beim Neustart wird das Systemprotokoll des beendeten Prozesses erneut gelesen (`journalctl --user _PID=…`, begrenzt auf 200 Linien und 3 s. Nur Identifikatoren werden beibehalten: Domain ()`Gtk`), Ebene, C-Datei und Zeile, Funktion, Bibliotheksnamen (`libpixbufloader-svg.so`) und Indizes (`missing_library`, `gtk_assertion`, `x_io_error`…). Keine Rohmeldungen oder Pfade.
- Angefordertes Beenden (`SIGTERM`, `SIGHUP`, `SIGINT` : Abmelden, `kill`, Ctrl+C) ist **nicht** ein Absturz: Es wird lokal protokolliert (`local-*.json`und niemals übertragen.

Berichte nach Schema 2 werden weiterhin mit denselben Gruppierungssignaturen akzeptiert.

<a id="vérifications-locales-sans-compte-cloudflare"></a>

### Lokale Überprüfungen ohne Cloudflare-Konto

```sh
npm ci --prefix services/crash-relay/cloudflare
npm test --prefix services/crash-relay/cloudflare
```

Der Test baut mit einer festgelegten Wrangler-Version und verwendet anschließend die tatsächliche `workerd` -Laufzeitumgebung über Miniflare. Die API GitHub wird simuliert: Validierung, Ablehnung zu großer Anfragedaten, Fehler und Wiederholungsversuch, Deduplizierung über Neustarts hinweg, Nebenläufigkeit, Limits pro Client und Tageskontingente. Kein echtes issue wird erstellt.

<a id="activation-dans-ton-compte"></a>

### Im eigenen Konto aktivieren

1. Erstellen oder Verwenden eines Kontos **Cloudflare Workers Free** Wählen Sie Ihre Subdomain `workers.dev`.
2. Erlauben Sie den Einsatz von a Token von Cloudflare, beschränkt auf Workers und Durable Objects im eigenen Konto. Bewahren Sie das Token im Systemschlüsselbund auf und übergeben Sie es vorübergehend an Wrangler über `CLOUDFLARE_API_TOKEN`, mit `CLOUDFLARE_ACCOUNT_ID`. Erstellen Sie keine Datei mit dem Token lokal, `.env` oder `.dev.vars` im Klartext. Kein Token für die oben genannten lokalen Kontrollen erforderlich ist.
3. Start `npm run deploy --prefix services/crash-relay/cloudflare`Die Konfiguration erzeugt nur den Worker, seinen Limiter und das Durable Object. SQLite im kostenlosen Tarif verfügbar.
4. Im Cloudflare-Dashboard fügen Sie die Variable hinzu **Geheimnis** `GITHUB_TOKEN` (verschlüsselt), mit Schreibberechtigung für Issues ausschließlich in `OlivierLB/Galeata` . `GITHUB_REPOSITORY` ist bereits ohne Geheimnis konfiguriert. Bis zum Token hinzugefügt wird, antwortet das Relay mit HTTP 503.
5. Überprüfung `/health` (Gegenwartskonfiguration), dann `/ready` : authentifizierter Lesezugriff aus GitHub ohne Erstellung eines issue, für 15 Minuten im Durable Object zwischengespeichert. Ein Token , das widerrufen wurde oder in weniger als 14 Tagen abläuft, führt zu HTTP 503. Dieser Lesezugriff weist keine Schreibberechtigung für Issues nach; überprüfen Sie diese einmal, indem Sie ausdrücklich ein Test- issue erstellen. Wenn GitHub keinen Header mit dem Ablaufdatum liefert, setzen Sie `GITHUB_TOKEN_EXPIRES_AT` (ISO-Datum) in Cloudflare Variablen. Ohne ein verfügbares Datum wird nur die aktuelle Gültigkeit geprüft.
6. Speicheradresse `https://galeata-crashes.<compte>.workers.dev/crashes` im Geheimen GitHub `GALEATA_CRASH_ENDPOINT` (Freigaben) und **variabel** Aktionen mit dem gleichen Namen: `scripts/install-local.sh` liest die Adresse mit `gh` bei lokalen Builds ein, ohne sie in den Quellcode zu schreiben. Die Umgebungsvariable des Builds kann sie weiterhin überschreiben. Der Client verwendet einen expliziten User-Agent Galeata für automatisierte Clients auf `workers.dev`.

Ein lokaler Build allein stellt das Relay nicht bereit. Die Bereitstellung erfordert Ihr Konto und das GitHub -Geheimnis bei Cloudflare. Eine GitHub Antwort, die nach issue -Erstellung kann bei Wiederholung ausnahmsweise ein Duplikat verursachen; das Protokoll zur Erstellung eines issue ist nicht strikt idempotent.

Referenzen: [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/), [SQLite Durable Objects im kostenlosen Tarif](https://developers.cloudflare.com/durable-objects/platform/pricing/), [address workers.dev und User-Agent](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).

<a id="exploitation-automatisée-sans-abonnement-supplémentaire"></a>

## Automatisierter Betrieb ohne zusätzliches Abonnement

Die Repository ist öffentlich und verwendet Standard-Linux-Runner von GitHub Actions sowie das bestehende Cloudflare-Konto im **Workers Free** . Aktivieren Sie weder Workers Paid noch kostenpflichtige Runner oder andere kostenpflichtige Produkte. Die Limits des kostenlosen Tarifs gelten weiterhin.

In GitHub → Einstellungen → Geheimnisse und Variablen → Aktionen, konfigurieren :

- `GALEATA_CRASH_ENDPOINT` HTTPS-Adresse endet mit `/crashes`, wird Release-Builds übergeben (überschreibt die Standardadresse). Ohne diesen Wert schlägt die Veröffentlichung eines Tags fehl.
- `CLOUDFLARE_ACCOUNT_ID` : ID des einzigen Bereitstellungskontos.
- `CLOUDFLARE_API_TOKEN` : Token , ausschließlich für dieses Konto, mit den Berechtigungen Workers Scripts Edit und Account Settings Read. Beschränken Sie es auf dieses Konto und legen Sie ein Ablaufdatum fest. Verwenden Sie keinen globalen Schlüssel erneut und geben Sie das Token in einem Gespräch.

Diese Werte werden nicht in versionierten Dateien gespeichert. Die Relay-Adresse ist zwangsläufig in der verteilten Binärdatei sichtbar. `GITHUB_TOKEN` bleibt ausschließlich in den Worker-Secrets; der Bereitstellungsworkflow ersetzt es nicht.

Der Workflow `Crash relay` testet PRs ohne Secrets und stellt Relay-Änderungen erst nach erfolgreichen Tests für `main` bereit. Eine manuelle Ausführung von `main` ermöglicht die erneute Bereitstellung. Die tägliche Prüfung ruft `/ready` auf und schlägt fehl, wenn das Relay nicht verfügbar ist, das Token ungültig ist oder bald abläuft. Aktivieren Sie persönliche Benachrichtigungen bei Fehlern von GitHub Actions: GitHub → Settings → Notifications → Actions. Geplante Ausführungen hängen von GitHub ab; sie können verzögert oder bei längerer Inaktivität deaktiviert werden im Repository öffentlich.

Vorkommnisse aktualisieren dasselbe issue , auch wenn es geschlossen ist, ohne es automatisch wieder zu öffnen. Ein Alarm bündelt Zähleraktualisierungen stündlich und wiederholt sie bei Fehlern oder Kontingentüberschreitung. Er erhält den Text des issue und ersetzt nur den Zählerblock. Berichte nach Schema 2 werden 30 Tage lang anhand ihrer ID dedupliziert (bis zu 100.000 IDs). Wiederholte Übertragungen älterer Berichte ohne ID können mehrfach gezählt werden. Der Zähler gibt daher empfangene Berichte an, nicht garantiert die Anzahl unterschiedlicher Abstürze. Vollständige Berichte werden nicht im Durable Object gespeichert.

Bei der Migration bleiben alte Signaturen ohne issue -Nummer eine Stunde lang dedupliziert; das zugehörige issue wird nicht automatisch importiert. Eine GitHub Antwort, die nach der Erstellung verloren geht, kann ausnahmsweise weiterhin ein Duplikat verursachen.

Referenzen: [Einsatz GitHub Aktionen](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [Arbeitnehmerquoten](https://developers.cloudflare.com/workers/platform/limits/), [Meldungen Maßnahmen](https://docs.github.com/en/account-and-profile/managing-subscriptions-and-notifications-on-github/setting-up-notifications/configuring-notifications).

<a id="rapports-et-détection"></a>

## Meldung und Aufdeckung

Die Anwendung hinterlässt für jeden Prozess eine Markierung und entfernt sie beim regulären Beenden. Beim nächsten Start prüft sie die Markierungen nicht mehr vorhandener Prozesse. Angeforderte Beendigungen, die anhand ihres Signals erkannt werden, bleiben lokal; alle anderen werden zu ausstehenden Berichten. Mehrere aktive Fenster gelten nicht als Abstürze. Verschwindet ein Prozess ohne auswertbares Signal, wird dies als anormales Ende eingestuft, ohne eine Ursache zu behaupten.

Der erweiterte Bericht (Schemata 2 und 3) enthält:

- Eine zufällige ID pro Bericht, die Version und den commit , der für den Build verwendet wurde.
- Linux, Architektur, numerische Kernel-Version und Anzeigetyp (Wayland/X11/unbekannt).
- Zeitstempel des Starts und des letzten Snapshots, Sitzungsdauer und RSS-Speicher in KiB.
- Die letzten 32 technischen Ereignisse: erlaubter Vorgangsname, Zeitstempel, Dauer, Ergebnis und allgemeiner Fehlercode.
- Bei einer Rust-Panik: Kategorie (assertion, unwrap, index, overflow oder andere), Quelldatei **am Galeata** relativ zum Repository, Zeile, Spalte und bis zu 32 Aufrufsymbole aus Galeata.

Unverarbeitete Panikmeldungen, absolute Pfade, Benutzer- und Rechnernamen, Befehlsargumente, Dateiinhalte und Gespräche sind ausgeschlossen. Die Token zur Unterscheidung wiederverwendeter PIDs bleibt ausschließlich in der lokalen Markierung und wird aus dem übermittelten Bericht entfernt.

Alle 15 Sekunden und bei jedem technischen Fehler wird atomar ein Snapshot gespeichert. Eine Panik löst eine sofortige Erfassung aus. Der Aufrufstapel hängt von den in der Binärdatei verfügbaren Symbolen ab und kann in einem optimierten Build leer sein. Schema 3 ergänzt den Snapshot um das tödliche Signal oder verfügbare native Kennungen. Bei SIGKILL oder einer Unterbrechung ohne wiederherstellbare Diagnosedaten lässt sich nur der letzte verfügbare Snapshot wiederherstellen; der Bericht behauptet nicht, die genaue Ursache zu kennen. Auch eine von der Anwendung abgefangene Panik wird beim regulären Beenden gespeichert.

Fehlgeschlagene Übermittlungen bleiben bis zum nächsten Start ausstehend (höchstens 16 Berichte, 32 KiB pro Bericht). Die Relay-Validierung erstellt ein Objekt anhand einer Zulassungsliste und lehnt beliebige technische Felder ab. Ältere Minimalberichte werden weiterhin akzeptiert.

Nur eine HTTP 204-Antwort vom Relais ermöglicht es dem Client, einen ausstehenden Bericht zu löschen. Lokale Diagnostik unterscheidet `crash.report_sent`, `crash.report_rejected` (HTTP 400 oder 413), `crash.report_deferred` (HTTP 429 oder 5xx) und `crash.report_failed` (Transportfehler oder unerwartete Antwort), ohne Adresse oder Antwortinhalt zu protokollieren. Tests vergleichen erlaubte native Vorgänge mit dem Relay-Validator und senden einen repräsentativen WebKit-Bericht an die echte Worker-Laufzeit mit GitHub als Mock. Die `/ready` -Prüfung überprüft den Zugriff auf GitHub ; sie weist allein nicht die Kompatibilität mit den von der Anwendung erzeugten Berichten nach.

Bereitstellen [`services/crash-relay/server.mjs`](../../services/crash-relay/server.mjs) mit Node 24 hinter einem HTTPS-Proxy, der Anfragerate und -größe begrenzt. Stellen Sie `GITHUB_TOKEN_FILE` über den Secretspeicher des Servers bereit und `GITHUB_REPOSITORY=OlivierLB/Galeata`. Die Token benötigt Issues-Schreibrechte ausschließlich für dieses Repository. Es ist niemals Teil der verteilten Anwendung. Das Relay gruppiert Berichte mit derselben Version, demselben Build und derselben Paniksignatur (Quelle, Zeile und Aufrufstapel) eine Stunde lang. Zwei unterschiedliche Ursachen in derselben Version erzeugen daher zwei issues. Die Deduplizierung erfolgt im Arbeitsspeicher und wird bei einem Neustart des Relays zurückgesetzt.

Das Default-Relay hört nur auf `127.0.0.1:8787`. `GET /health` gibt 204 zurück, wenn seine Konfiguration vorhanden ist (dies überprüft nicht die Rechte von Token am GitHub). Benutzer benötigen kein Konto. Die Tests senden keinen tatsächlichen Bericht: Die API GitHub wird simuliert.

<a id="déploiement-préparé"></a>

## Bereitstellungsvorlagen

Akten [`galeata-crash-relay.service`](../../services/crash-relay/galeata-crash-relay.service) und [`nginx.conf.example`](../../services/crash-relay/nginx.conf.example) am `services/crash-relay/` bieten einen Ausgangspunkt für einen Linux-Server mit Node 24, nginx und systemd mit Unterstützung für `LoadCredentialEncrypted` und `%d` (System 252 oder höher).

1. Kopie `services/crash-relay/server.mjs` und `services/crash-relay/core.mjs` unter `/opt/galeata-crash-relay/`, zugänglich für das Lesen durch den Dienst.
2. Verschlüsseltes Geheimnis in `/etc/credstore.encrypted/galeata-github-token` mit `systemd-creds encrypt --name=github-token - /etc/credstore.encrypted/galeata-github-token`, Bereitstellung der Token über die Standardeingabe aus dem Secretspeicher des Servers ein. Speichern Sie es weder im Shell-Verlauf noch im Repository.
3. Installieren Sie die systemd Einheit, dann laufen `systemctl daemon-reload` und `systemctl enable --now galeata-crash-relay`.
4. Passen Sie Domain und HTTPS-Zertifikate in der nginx-Vorlage an und prüfen Sie `nginx -t` vor dem erneuten Laden. Die Vorlage begrenzt Anfragerate und Berichtsgröße; HTTP-Zugriffe werden nicht protokolliert.
5. Überprüfung `curl --fail http://127.0.0.1:8787/health`, dann konfigurieren Sie den unten beschriebenen öffentlichen Build-Endpunkt. Die Erstellung des ersten echten Test- issue muss als ausdrückliche Prüfung auf dem Repository gewählt.

Diese Vorlagen werden auf dem Entwicklungsrechner nicht automatisch ausgeführt. Zur Aktivierung des Dienstes müssen Hosting, Domain und ein Secretspeicher für den Server bereitgestellt werden.

Compilieren der Anwendung mit `GALEATA_CRASH_ENDPOINT=https://votre-service/crashes` in der Rust-Buildumgebung gesetzt. Übergeben Sie die Variable bei einem Docker-Build auch an den Container. Ohne diese Einstellung bleiben die Berichte lokal; keine Übermittlung wird als erfolgreich gemeldet. Das Relay wird mitgeliefert, aber durch diese Änderung nicht bereitgestellt.

Schnittstellenvertrag GitHub : https://docs.github.com/en/rest/issues/issues#create-an-issue

Einsatzreferenzen: [systemd-Zugangsdaten](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Credentials), [nginx-Anfragelimit](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html).
