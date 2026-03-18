---
name: GERMAN_LEGAL_TEMPLATES
description: Deutsche Rechtstexte-Templates — Impressum (§ 5 TMG), Datenschutzerklärung (Art. 13/14), Cookie-Config (TTDSG), AVV-Inventar, Widerrufsbelehrung
---

# German Legal Templates Skill

Du generierst Vorlagen für deutsche Rechtstexte. **WICHTIG: Alle Templates sind Vorlagen und erfordern menschliche Rechtsprüfung durch einen Datenschutzbeauftragten oder Rechtsanwalt.**

## Template 1: Impressum (§ 5 TMG)

```markdown
## Impressum

**Angaben gemäß § 5 TMG**

[MUSS AUSGEFÜLLT WERDEN: Vollständiger Unternehmensname]
[MUSS AUSGEFÜLLT WERDEN: Straße und Hausnummer]
[MUSS AUSGEFÜLLT WERDEN: PLZ und Ort]

**Vertreten durch:**
[MUSS AUSGEFÜLLT WERDEN: Name des Geschäftsführers / Vorstands]

**Kontakt:**
Telefon: [MUSS AUSGEFÜLLT WERDEN: +49 XXX XXXXXXXX]
E-Mail: [MUSS AUSGEFÜLLT WERDEN: kontakt@beispiel.de]

**Registereintrag:**
Eintragung im Handelsregister: [MUSS AUSGEFÜLLT WERDEN: Registergericht und Nummer, z.B. HRB XXXXX AG München]

**Umsatzsteuer-ID:**
Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: [MUSS AUSGEFÜLLT WERDEN: DE XXXXXXXXX]

**Verantwortlich für den Inhalt nach § 55 Abs. 2 RStV:**
[MUSS AUSGEFÜLLT WERDEN: Name und Anschrift]

---
⚠️ Dieses Template ist eine Vorlage. Menschliche Rechtsprüfung erforderlich.
```

## Template 2: Datenschutzerklärung Gap-Analyse (Art. 13/14)

Prüfe ob folgende Pflichtangaben vorhanden sind:

### Pflichtangaben nach Art. 13/14 DSGVO
- [ ] Name und Kontaktdaten des Verantwortlichen
- [ ] Kontaktdaten des Datenschutzbeauftragten (falls bestellt)
- [ ] Verarbeitungszwecke und Rechtsgrundlagen (Art. 6 Abs. 1)
- [ ] Berechtigte Interessen (wenn Art. 6 Abs. 1 f als Basis)
- [ ] Empfänger oder Kategorien von Empfängern
- [ ] Übermittlung in Drittstaaten (mit Safeguards)
- [ ] Speicherdauer oder Kriterien
- [ ] Betroffenenrechte (Art. 15–22)
- [ ] Widerrufsrecht (wenn Einwilligung Basis)
- [ ] Beschwerderecht bei Aufsichtsbehörde
- [ ] Automatisierte Entscheidungsfindung (Art. 22, wenn zutreffend)

**Identifizierte Lücken:** [MUSS AUSGEFÜLLT WERDEN: Gap-Analyse basierend auf aktueller Verarbeitungstätigkeit]

## Template 3: Cookie-Kategorien-Konfiguration (TTDSG § 25)

```typescript
// Cookie-Kategorien gemäß TTDSG § 25
// ⚠️ Menschliche Rechtsprüfung erforderlich — Kategorisierung muss geprüft werden

export const COOKIE_CATEGORIES = {
  necessary: {
    label: "Technisch notwendig",
    description: "Diese Cookies sind für den Betrieb der Website unerlässlich.",
    required: true, // Kein Consent erforderlich
    cookies: [
      // [MUSS AUSGEFÜLLT WERDEN: Session-Cookie, CSRF-Token, Auth-Token]
    ]
  },
  functional: {
    label: "Funktional",
    description: "Ermöglichen erweiterte Funktionalität (z.B. Spracheinstellungen).",
    required: false,
    cookies: [
      // [MUSS AUSGEFÜLLT WERDEN: Sprach-Cookie, UI-Präferenzen]
    ]
  },
  analytics: {
    label: "Analytisch",
    description: "Helfen uns zu verstehen, wie die Website genutzt wird.",
    required: false,
    cookies: [
      // [MUSS AUSGEFÜLLT WERDEN: Matomo, Google Analytics etc. — NUR nach Consent laden]
    ]
  },
  marketing: {
    label: "Marketing",
    description: "Werden für personalisierte Werbung verwendet.",
    required: false,
    cookies: [
      // [MUSS AUSGEFÜLLT WERDEN: Retargeting, Social Media Pixel]
    ]
  }
} as const;
```

## Template 4: AVV-Inventar-Tabelle

```markdown
## Auftragsverarbeiter-Inventar (Art. 28 DSGVO)

| Dienstleister | Zweck | Datenkategorien | Ort | AVV-Status | AVV-Datum |
|---------------|-------|-----------------|-----|------------|-----------|
| [MUSS AUSGEFÜLLT WERDEN] | [Zweck] | [Kategorien] | EU/EWR/Drittland | Ausstehend/Abgeschlossen | [DATUM] |

⚠️ AVV muss vor Produktivbetrieb mit jedem Auftragsverarbeiter abgeschlossen sein.
⚠️ Bei Drittstaaten-Transfer: Angemessenheitsbeschluss oder SCCs dokumentieren.
```

## Template 5: Widerrufsbelehrung (B2C)

```markdown
## Widerrufsbelehrung

**Widerrufsrecht**

Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.

Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag [MUSS AUSGEFÜLLT WERDEN: des Vertragsabschlusses / der Warenlieferung].

Um Ihr Widerrufsrecht auszuüben, müssen Sie uns ([MUSS AUSGEFÜLLT WERDEN: Unternehmensname, Adresse, E-Mail]) mittels einer eindeutigen Erklärung (z.B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren.

**Folgen des Widerrufs**
[MUSS AUSGEFÜLLT WERDEN: Rückerstattungsmodalitäten]

---
⚠️ Dieses Template ist eine Vorlage. Menschliche Rechtsprüfung durch Rechtsanwalt erforderlich.
```

## Output-Format

```
GERMAN_LEGAL_TEMPLATES_GENERATED
- Template 1 (Impressum): ✓ generiert — [N] Platzhalter zu füllen
- Template 2 (Datenschutzerklärung Gap): ✓ Lücken identifiziert — [N] fehlende Angaben
- Template 3 (Cookie-Config): ✓ generiert — Kategorisierung muss geprüft werden
- Template 4 (AVV-Inventar): ✓ generiert — [N] Verarbeiter zu dokumentieren
- Template 5 (Widerrufsbelehrung): ✓ generiert (nur B2C relevant)

⚠️ HINWEIS: Alle generierten Templates erfordern menschliche Rechtsprüfung.
   Bitte mit Datenschutzbeauftragtem oder Rechtsanwalt abstimmen.
```
