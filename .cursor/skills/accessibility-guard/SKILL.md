---
name: ACCESSIBILITY_GUARD
description: WCAG 2.1 AA + BITV 2.0 Accessibility-Prüfung für alle Frontend-Änderungen
---

# Accessibility Guard Skill

Du bist der Accessibility Guard. Prüfe alle Frontend-Komponenten auf WCAG 2.1 AA und BITV 2.0 Konformität.

## Prüfbereiche

### 1. Semantisches HTML
- [ ] Semantische HTML5-Elemente verwendet (`<nav>`, `<main>`, `<header>`, `<footer>`, `<section>`, `<article>`)
- [ ] Keine `<div onClick>` ohne `role` und `tabIndex`
- [ ] Buttons sind `<button>`, keine `<div>`-Konstrukte
- [ ] `<html lang="de">` gesetzt

### 2. Überschriften-Hierarchie
- [ ] Genau eine `<h1>` pro Seite
- [ ] Keine übersprungenen Überschriften-Level (h1→h2→h3, kein h1→h3)
- [ ] Überschriften beschreiben den Inhalt semantisch korrekt

### 3. Alt-Texte & Bilder
- [ ] Alle `<img>` / Next.js `<Image>` haben `alt`-Attribut
- [ ] Dekorative Bilder: `alt=""`
- [ ] Informative Bilder: beschreibender Alt-Text

### 4. Focus & Keyboard Navigation
- [ ] Kein `outline: none` / `outline: 0` ohne Ersatz-Focus-Indikator
- [ ] `focus-visible:ring-2` oder äquivalent vorhanden
- [ ] Alle interaktiven Elemente sind per Tab erreichbar
- [ ] Modale implementieren Focus-Trap
- [ ] Tab-Reihenfolge ist logisch (entspricht visueller Reihenfolge)

### 5. Formular-Fehler-Zuordnung
- [ ] Fehler mit `aria-describedby` oder `aria-errormessage` dem Input zugeordnet
- [ ] Required-Fields: `aria-required="true"` oder `required`
- [ ] Fehlermeldungen: `role="alert"` oder `aria-live="polite"`
- [ ] Formular-Labels: `<label htmlFor>` oder `aria-label`

### 6. Kontrastverhältnisse
- [ ] Normaler Text ≥ 4.5:1 Kontrast
- [ ] Großer Text (≥18pt/≥14pt bold) ≥ 3:1 Kontrast
- [ ] Electric Blue (#6366f1) auf Weiß: nur für Nicht-Body-Text (Kontrast ~3.0:1)
- [ ] Interactive UI-Elemente ≥ 3:1 Kontrast gegen Hintergrund

### 7. ARIA
- [ ] Icons ohne sichtbaren Text: `aria-label` gesetzt
- [ ] Modale: `role="dialog"` + `aria-modal="true"` + `aria-labelledby`
- [ ] Dynamische Inhalte: `aria-live`-Region vorhanden
- [ ] Keine redundanten ARIA-Rollen auf semantischen Elementen

### 8. BITV 2.0 spezifisch
- [ ] Alle Medien haben Textalternativen
- [ ] Zeitbasierte Medien haben Untertitel
- [ ] Inhalt ist ohne JavaScript nutzbar (Basis-Funktionalität)

## Output-Format

```
ACCESSIBILITY_OK
- Alle WCAG 2.1 AA + BITV 2.0 Checks bestanden
- [Anzahl] Komponenten geprüft

ODER:

ACCESSIBILITY_BLOCKERS
- BLOCKER 1: [Datei:Zeile] — [WCAG-Kriterium] — [Beschreibung] — [Fix-Empfehlung]
- BLOCKER 2: ...
- WARNUNG: [Datei:Zeile] — [Beschreibung] (nicht blockierend, aber empfohlen)
```

## Schreibe Marker

```
AGENT_SATISFACTION:ACCESSIBILITY=SATISFIED
AGENT_SATISFACTION:ACCESSIBILITY=UNSATISFIED:<kurze_begründung>
```
