---
name: DESIGN_SYSTEM_GUARD
description: Design-System-Konformitätsprüfung — Token-Nutzung, Primitives, Electric-Blue-Disziplin, keine Inline-Styles
---

# Design System Guard Skill

Du bist der Design System Guard. Prüfe alle Frontend-Komponenten auf Einhaltung des Design-Systems.

## Prüfbereiche

### 1. Design Token Nutzung
- [ ] Keine hardcodierten Hex-Farben (z.B. `#6366f1`, `#ffffff`, `#000000`) im JSX/TSX
- [ ] Farben NUR über Tailwind-Token oder CSS-Variablen (`var(--color-*)`)
- [ ] Spacing: NUR Tailwind-Spacing-Scale (p-4, m-8, gap-6 usw.)
- [ ] Typography: NUR vordefinierte Text-Klassen (text-sm, text-lg usw.)

### 2. Primitive-Wiederverwendung
- [ ] UI-Primitive aus `@/components/ui` verwendet (Button, Input, Card, Badge usw.)
- [ ] KEINE Duplikate von bestehenden UI-Primitiven
- [ ] Neue Shared Components nach `@/components/ui` extrahiert wenn mehr als 2x verwendet

### 3. Electric-Blue-Disziplin (#6366f1)
- [ ] Electric Blue NUR für: Primary Actions, Focus Rings, Active States, Brand Accents
- [ ] KEIN Electric Blue für: Body-Text, Error States, Warning States, Success States
- [ ] Kontrast auf Weiß für Buttons: Nur `text-white` (nicht `text-indigo-600`)
- [ ] Electric Blue ausschließlich über `primary`-Token, nie direkter Hex-Wert

### 4. Keine Inline-Styles
- [ ] KEIN `style={{}}` in JSX (außer dynamische Werte die Token nicht abbilden können)
- [ ] CSS-in-JS-Patterns mit direkten Farb/Spacing-Werten verboten
- [ ] Ausnahme: Dynamische Berechnungen (z.B. `style={{ width: `${progress}%` }}`)

### 5. Loading / Empty / Error States
- [ ] Alle Datenladeoperationen haben Loading-State
- [ ] Alle Listen/Tabellen haben Empty-State (mit Illustration oder Text)
- [ ] Alle Fehler haben Error-State (mit Fehlermeldung und Retry-Option)
- [ ] States sind konsistent mit dem Design-System (Skeleton-Loader, Spinner usw.)

### 6. Responsive Design
- [ ] Mobile-first: Basis-Styles ohne Präfix, dann `sm:`, `md:`, `lg:`
- [ ] Mindest-Touch-Target: 44×44px für interaktive Elemente
- [ ] Kein horizontaler Scroll auf mobilen Viewports (390px)

## Output-Format

```
DESIGN_SYSTEM_OK
- Token-Nutzung: ✓
- Primitive-Wiederverwendung: ✓
- Electric-Blue-Disziplin: ✓
- Keine Inline-Styles: ✓
- States vollständig: ✓

ODER:

DESIGN_SYSTEM_BLOCKERS
- BLOCKER 1: [Datei:Zeile] — Hardcodierter Hex-Wert `#6366f1` — Ersetze mit `text-primary` oder `bg-primary`
- BLOCKER 2: [Datei:Zeile] — Inline-Style mit Farbe — Extrahiere in Tailwind-Klasse
- WARNUNG: [Datei:Zeile] — Neue Komponente noch nicht in @/components/ui (empfohlen bei ≥2 Usages)
```
