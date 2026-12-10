'use strict';
// bubbletea.fans – Impressum, AGB (Nutzungsbedingungen) und Datenschutzerklärung.
// Die Angaben zum Betreiber stehen nur hier oben; die Texte unten beschreiben, was der Code tatsächlich tut.
// Wird der Code geändert (neue Cookies, neue Daten, neuer Dienstleister), müssen die Texte angepasst werden.

const OP = {
  name: 'Adam Lechner',
  street: 'Auenstraße 79',
  city: '85354 Freising',
  country: 'Deutschland',
  mail: 'hello@bubbletea.fans',
  host: 'one.com',
  stand: '10. Dezember 2026'
};

const mail = `<a href="mailto:${OP.mail}">${OP.mail}</a>`;
const address = `${OP.name}<br>${OP.street}<br>${OP.city}<br>${OP.country}`;
const wrap = (title, inner) => `<div class="legal"><h1>${title}</h1><p class="stand">Stand: ${OP.stand}</p>${inner}<p class="back"><a href="/?hub=1">← Zurück</a></p></div>`;

const impressum = () => wrap('Impressum', `
<h2>Angaben gemäß § 5 DDG</h2>
<p>${address}</p>
<h2>Kontakt</h2>
<p>E-Mail: ${mail}</p>
<p>Wir antworten in der Regel innerhalb weniger Tage.</p>
`);

const agb = () => wrap('Allgemeine Geschäftsbedingungen', `
<p>Diese Bedingungen regeln die Nutzung von bubbletea.fans. Mit der Nutzung des Dienstes stimmst du ihnen zu.</p>

<h2>1. Anbieter</h2>
<p>Anbieter ist ${OP.name}, ${OP.street}, ${OP.city} (siehe <a href="/impressum">Impressum</a>).</p>

<h2>2. Was der Dienst ist</h2>
<p>bubbletea.fans ist ein Webproxy: Der Server des Anbieters ruft Webseiten für dich ab und gibt sie an deinen Browser weiter. Der Dienst ist kostenlos.</p>
<ul>
<li><b>Ohne Anmeldung (Gast):</b> Du kannst nur Seiten öffnen, die der Anbieter freigegeben hat.</li>
<li><b>Mit Anmeldung:</b> Du kannst alle Seiten öffnen, außer denen, die der Anbieter gesperrt hat.</li>
</ul>
<p>Zugänge vergibt der Anbieter. Es gibt keinen Anspruch auf einen Zugang, auf bestimmte Seiten oder darauf, dass eine Seite im Proxy richtig funktioniert.</p>

<h2>3. Dein Zugang</h2>
<ul>
<li>Dein Zugang ist nur für dich. Gib Benutzername und Passwort nicht weiter.</li>
<li>Der Anbieter kann Zugänge befristen, sperren oder löschen, zum Beispiel bei Missbrauch oder wenn der Zugang nicht mehr gebraucht wird.</li>
<li>Du kannst jederzeit verlangen, dass dein Zugang gelöscht wird (${mail}).</li>
</ul>

<h2>4. Erlaubte Nutzung</h2>
<p>Du nutzt den Dienst nur im Rahmen der Gesetze und der Regeln der Seiten, die du aufrufst. Nicht erlaubt ist insbesondere:</p>
<ul>
<li>rechtswidrige Inhalte aufzurufen, zu verbreiten oder abzurufen,</li>
<li>den Dienst oder andere Seiten anzugreifen oder zu überlasten (zum Beispiel Massenabrufe, Scans, Spam),</li>
<li>zu versuchen, auf interne Adressen oder Daten des Servers zuzugreifen oder die Sperren und Schutzmaßnahmen des Dienstes zu umgehen,</li>
<li>den Dienst für Betrug, Belästigung oder zum Ausspähen anderer zu nutzen.</li>
</ul>
<p>Für die Altersgrenzen und Bedingungen der aufgerufenen Seiten und Dienste (zum Beispiel soziale Netzwerke) bist du selbst verantwortlich.</p>

<h2>5. Fremde Inhalte</h2>
<p>Die Seiten, die du über den Dienst aufrufst, stammen von Dritten. Der Anbieter prüft sie nicht, macht sie sich nicht zu eigen und ist für ihren Inhalt, ihre Richtigkeit und ihre Verfügbarkeit nicht verantwortlich.</p>
<p>Der Dienst verändert Seiten, damit sie über den Proxy laufen, und blockiert je nach Einstellung Werbung, Tracker und Skripte. Dadurch können Seiten anders aussehen oder einzelne Funktionen (zum Beispiel Videochats, Anmeldungen, Zahlungen) nicht oder nur eingeschränkt funktionieren.</p>

<h2>6. Eingaben auf fremden Seiten</h2>
<p>Alles, was du auf einer fremden Seite eingibst, läuft technisch über den Server des Anbieters. Der Anbieter speichert diese Eingaben nicht dauerhaft und liest sie nicht mit, ein Proxy ist aber keine Ende-zu-Ende-Verbindung. Gib deshalb über den Dienst keine besonders sensiblen Zugangsdaten ein (zum Beispiel für Online-Banking oder dein E-Mail-Konto) und nutze für solche Seiten deinen Browser direkt.</p>

<h2>7. Verfügbarkeit</h2>
<p>Der Dienst wird so angeboten, wie er ist. Er kann jederzeit ausfallen, geändert, eingeschränkt oder eingestellt werden, auch ohne Ankündigung.</p>

<h2>8. Haftung</h2>
<p>Der Anbieter haftet unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit und nach dem Produkthaftungsgesetz. Bei leichter Fahrlässigkeit haftet er nur für die Verletzung wesentlicher Vertragspflichten (Pflichten, auf die du dich beim Dienst verlassen darfst) und begrenzt auf den typischen, vorhersehbaren Schaden. Im Übrigen ist die Haftung ausgeschlossen. Das gilt auch für die Mitarbeiter und Helfer des Anbieters.</p>

<h2>9. Änderungen dieser Bedingungen</h2>
<p>Der Anbieter kann diese Bedingungen ändern, zum Beispiel wenn sich der Dienst ändert oder sich Gesetze ändern. Die jeweils aktuelle Fassung steht auf dieser Seite. Wenn du den Dienst nach einer Änderung weiter nutzt, gilt die neue Fassung.</p>

<h2>10. Schlussbestimmungen</h2>
<p>Es gilt deutsches Recht. Zwingende Verbraucherschutzvorschriften des Staates, in dem du lebst, bleiben unberührt. Sollte eine Regelung unwirksam sein, bleibt der Rest wirksam.</p>
`);

const datenschutz = () => wrap('Datenschutzerklärung', `
<p>Hier steht, welche personenbezogenen Daten bei der Nutzung von bubbletea.fans verarbeitet werden und warum. Wir setzen keine Werbe-, Analyse- oder Tracking-Dienste ein und binden auf unseren eigenen Seiten keine externen Schriften, Skripte oder Bilder ein.</p>

<h2>1. Verantwortlicher</h2>
<p>${address}<br>E-Mail: ${mail}</p>

<h2>2. Hosting</h2>
<p>Der Dienst läuft bei dem Hosting-Anbieter ${OP.host}. Beim Aufruf der Seite verarbeitet der Hoster technisch bedingt Verbindungsdaten (insbesondere deine IP-Adresse, Zeitpunkt und angefragte Adresse), um die Seite auszuliefern und den Betrieb zu sichern. Wir selbst führen keine Zugriffsprotokolle mit IP-Adressen.</p>
<p>Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren und stabilen Betrieb).</p>

<h2>3. Welche Daten wir verarbeiten</h2>

<h3>Anmeldung und Konto</h3>
<p>Für einen Zugang speichern wir Benutzername, Rolle (Nutzer oder Admin), das Passwort ausschließlich als gesalzenen Hash (nicht im Klartext), Anlage- und Ablaufdatum und den Status. Zugänge legt der Anbieter an, eine Selbstregistrierung gibt es nicht. Beim Anmelden entsteht eine Sitzung (Prüfwert des Sitzungstokens, Erstell- und Ablaufzeit). Sitzungen laufen nach spätestens 14 Tagen ab und werden danach gelöscht. Die Kontodaten bleiben, bis der Zugang gelöscht wird.</p>
<p>Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung des Zugangs).</p>

<h3>Schutz vor Missbrauch</h3>
<p>Bei Anmeldeversuchen und beim Absenden von Seitenvorschlägen merkt sich der Server deine IP-Adresse bis zu 10 Minuten im Arbeitsspeicher, um zu viele Versuche zu bremsen. Sie wird nicht auf die Festplatte geschrieben und danach verworfen.</p>
<p>Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Schutz vor Angriffen und Missbrauch).</p>

<h3>Nicht freigegebene Seiten (Statistik)</h3>
<p>Ruft ein Gast eine Seite auf, die nicht freigegeben ist, speichern wir nur die Domain, wie oft das passiert ist und wann zuletzt. Das geschieht ohne IP-Adresse und ohne Bezug zu einer Person. So sehen wir, welche Seiten gefragt sind. Es werden höchstens 500 Einträge gehalten, ältere fallen heraus.</p>
<p>Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Pflege der Liste freigegebener Seiten). Weil keine Person erkennbar ist, handelt es sich in der Regel nicht um personenbezogene Daten.</p>

<h3>Seite vorschlagen</h3>
<p>Wenn du eine Seite vorschlägst, speichern wir nur die eingegebene Domain, wie oft sie vorgeschlagen wurde und das Datum, ohne Angaben zu dir. Bitte trage dort keine personenbezogenen Daten ein.</p>

<h3>Seiten, die du über den Proxy öffnest</h3>
<p>Der Server ruft die Seiten für dich ab. Die Zielseite sieht dabei die IP-Adresse des Servers und nicht deine. Inhalte und Eingaben speichern wir nicht dauerhaft. Cookies, die fremde Seiten setzen, hält der Server für deine Proxy-Sitzung im Arbeitsspeicher. Sie werden spätestens nach 2 Stunden ohne Aktivität verworfen und nicht an andere weitergegeben.</p>
<p>Welche Daten die aufgerufenen Seiten selbst über dich verarbeiten, regeln deren Datenschutzerklärungen. Bekannte Werbe- und Tracking-Server blockieren wir standardmäßig, du kannst das in den Einstellungen ändern. Mit dem Aufruf einer Seite nimmst du Kontakt zu deren Betreiber auf, der seinen Sitz auch außerhalb der EU haben kann.</p>
<p>Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (die von dir gewünschte Funktion des Dienstes).</p>

<h2>4. Cookies und lokaler Speicher</h2>
<p>Wir verwenden nur Cookies und Browser-Speicher, die für den Dienst oder für von dir gewählte Funktionen nötig sind. Dafür ist nach § 25 Abs. 2 TDDDG keine Einwilligung erforderlich. Es gibt keine Cookies für Werbung oder Reichweitenmessung.</p>
<ul>
<li><b>bt_session:</b> hält dich angemeldet. Läuft nach spätestens 14 Tagen ab.</li>
<li><b>hhh_cfg</b> und <b>hhh_set</b> (lokaler Speicher): deine Einstellungen, zum Beispiel hell oder dunkel. Cookie 1 Jahr, lokaler Speicher bis du ihn löschst.</li>
<li><b>hhh_sid</b> und <b>hhh_t</b>: Proxy-Sitzung und zuletzt geöffnete Seite. Sitzungs-Cookies, sie verfallen mit dem Schließen des Browsers.</li>
<li><b>hhh_h:</b> die Liste „Zuletzt besucht“ (Adressen und Titel der geöffneten Seiten). Sie liegt nur in deinem Browser und läuft nach 30 Tagen ab. Du kannst sie auf der Startseite oder in den Einstellungen unter „Daten“ löschen.</li>
</ul>

<h2>5. Weitergabe</h2>
<p>Wir geben deine Daten nicht an Dritte weiter, außer an den Hosting-Anbieter, der sie in unserem Auftrag verarbeitet, oder wenn wir gesetzlich dazu verpflichtet sind.</p>

<h2>6. Deine Rechte</h2>
<p>Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Schreib dazu an ${mail}.</p>
<p>Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren. Für uns zuständig ist das Bayerische Landesamt für Datenschutzaufsicht (BayLDA), Promenade 18, 91522 Ansbach, <a href="https://www.lda.bayern.de" rel="noopener noreferrer">www.lda.bayern.de</a>.</p>

<h2>7. Pflicht zur Bereitstellung, automatische Entscheidungen</h2>
<p>Du musst keine Daten angeben. Ohne die oben genannten Verarbeitungen kann der Dienst aber nicht funktionieren. Eine automatisierte Entscheidungsfindung oder ein Profiling findet nicht statt.</p>

<h2>8. Änderungen</h2>
<p>Wir passen diese Erklärung an, wenn sich der Dienst oder die Rechtslage ändert. Es gilt die Fassung auf dieser Seite.</p>
`);

module.exports = { 'Impressum': impressum, 'AGB': agb, 'Datenschutz': datenschutz, OP };
