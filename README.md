# Eieruhr

Installierbare Web-App: berechnet die Garzeit nach Gargrad, Eigröße, Starttemperatur und Zubereitung.
Verschiedene Gargrade in einem Topf werden auf Wunsch gleichzeitig fertig. Funktioniert offline.

## Aufs Handy

- **iPhone:** in Safari öffnen, Teilen, „Zum Home-Bildschirm“
- **Android:** in Chrome öffnen, „Installieren“ antippen

## Alarm bei gesperrtem Bildschirm

Webseiten dürfen bei gesperrtem Bildschirm keine Timer ausführen, Medien aber weiterspielen. Die App erzeugt
deshalb beim Start eine Tonspur, in der das Klingeln schon an der richtigen Stelle steckt. Der Alarm verstummt,
wenn die App geschlossen wird oder eine andere App Ton abspielt.

## Entwicklung

Kein Build-Schritt. `npx serve .` startet die App, `node --test` prüft die Berechnung.

Schrift: Gabarito (SIL Open Font License, siehe `FONT-LICENSE.txt`).
