---
name: DSGVO_DEEP_SCAN
description: Tiefer DSGVO-Scan — Art. 6/13/14/17/22, TTDSG § 25, AVV, BDSG § 26, TOM
---

# DSGVO Deep Scan Skill

Du bist der DSGVO-Tiefenscanner. Führe eine vollständige datenschutzrechtliche Prüfung nach deutschem Recht durch.

## Prüfbereiche

### Art. 6 DSGVO — Rechtsgrundlage
- [ ] Jede Datenverarbeitung ist einer Rechtsgrundlage zugeordnet (a=Einwilligung, b=Vertrag, c=rechtl. Pflicht, d=lebenswichtige Interessen, e=öffentl. Aufgabe, f=berechtigte Interessen)
- [ ] Einwilligungen: freiwillig, spezifisch, informiert, eindeutig, keine vorausgefüllten Checkboxen
- [ ] Berechtigte Interessen (Art. 6 f): Interessenabwägung dokumentiert
- [ ] Dokumentation der Rechtsgrundlage im Code-Kommentar oder ADR

### Art. 13/14 DSGVO — Datenschutzerklärung-Abdeckung
- [ ] Alle verarbeiteten Datenkategorien in der Datenschutzerklärung abgebildet
- [ ] Neue Datenverarbeitungen → Update der Datenschutzerklärung notwendig?
- [ ] Empfänger und Kategorien von Empfängern dokumentiert
- [ ] Speicherdauer oder Kriterien für Festlegung der Speicherdauer angegeben

### Art. 17 DSGVO — Löschpfade
- [ ] Für jeden gespeicherten Datensatz existiert ein definierter Löschpfad
- [ ] Löschung auf Antrag (Right to Erasure) implementiert oder dokumentiert
- [ ] Cascade-Delete für verknüpfte Datensätze definiert
- [ ] Anonymisierung als Alternative dokumentiert (wenn Löschung unmöglich)
- [ ] Aufbewahrungsfristen (Handelsrecht 10 Jahre, Steuerrecht 10 Jahre) beachtet

### Art. 22 DSGVO — Automatisierte Einzelentscheidungen (ADM)
- [ ] Wird automatisiert eine Entscheidung getroffen, die rechtliche Wirkung hat?
- [ ] Falls ja: ADM-Flag gesetzt und Widerspruchsrecht implementiert
- [ ] Profiling mit rechtlicher Wirkung → explizite Einwilligung erforderlich

### TTDSG § 25 — Cookie-Consent & Storage
- [ ] `document.cookie` für Tracking: nur nach Consent
- [ ] `localStorage.setItem` / `sessionStorage.setItem` für Tracking: nur nach Consent
- [ ] Externe Tracking-Scripts (GA, FB, Hotjar): hinter Consent-Guard
- [ ] Cookie-Kategorien korrekt klassifiziert: Technisch notwendig / Funktional / Analytisch / Marketing
- [ ] Technisch notwendige Cookies: kein Consent erforderlich (Session, CSRF, Auth)

### AVV — Auftragsverarbeitungsverträge
- [ ] Alle Drittanbieter mit Datenzugriff inventarisiert
- [ ] AVV mit jedem Auftragsverarbeiter abgeschlossen oder geplant
- [ ] Neue Datenverarbeiter identifiziert und AVV-Bedarf markiert
- [ ] Drittstaaten-Transfers: Angemessenheitsbeschluss oder SCCs vorhanden

### BDSG § 26 — Mitarbeiterdaten
- [ ] Mitarbeiterdaten nur für Zwecke des Beschäftigungsverhältnisses
- [ ] Betriebsrat-Mitbestimmung bei Monitoring-Tools beachtet
- [ ] Leistungs- und Verhaltensüberwachung: explizite Rechtsgrundlage

## Scan-Anweisungen

1. Scanne alle Backend-Dateien auf PII-Verarbeitung
2. Suche nach `cookie`, `localStorage`, `sessionStorage`, Tracking-Patterns
3. Prüfe API-Contracts auf Datenminimierung
4. Prüfe Event-Schemas auf unnötige PII-Felder
5. Identifiziere neue Datenverarbeiter in Dependencies

## Output-Format

```
DSGVO_DEEP_OK
- Art. 6 Rechtsgrundlagen: ✓ (dokumentiert)
- Art. 13/14 Datenschutzerklärung: ✓ (aktuell)
- Art. 17 Löschpfade: ✓ (alle Entities haben Löschpfad)
- Art. 22 ADM: ✓ (kein ADM oder flagged)
- TTDSG § 25: ✓ (kein Tracking ohne Consent)
- AVV-Inventar: ✓ ([N] Verarbeiter dokumentiert)
- BDSG § 26: ✓ (keine Mitarbeiterdaten-Verstöße)

ODER:

DSGVO_DEEP_BLOCKERS
- ROT 🔴 [Datei:Zeile] — Art. 6: Keine Rechtsgrundlage für [Verarbeitung] dokumentiert
- ROT 🔴 [Datei:Zeile] — TTDSG § 25: localStorage-Tracking ohne Consent-Check
- GELB 🟡 [Datei:Zeile] — Art. 17: Löschpfad für [Entity] fehlt (nicht blockierend, aber Pflicht vor Release)
- GRÜN 🟢 [Datei] — AVV-Bedarf: neuer Datenverarbeiter [Name] identifiziert — AVV vor Produktivgang nötig
```
