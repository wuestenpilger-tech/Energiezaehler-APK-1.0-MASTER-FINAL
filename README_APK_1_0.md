# Energiezähler APK 1.0 – MASTER FINAL (Build Ready)

# Energiezähler APK 1.0 Master

Dies ist der bereinigte Master- und Referenzstand des Energiezählers. Funktionen und vorhandene Datenstruktur bleiben unverändert.

## GitHub-Build

Nach dem Push auf den Branch `main` startet GitHub Actions automatisch. Der Workflow:

1. richtet Node.js 22 und Java 21 ein,
2. installiert Capacitor und `@capacitor/assets`,
3. erzeugt das Android-Projekt,
4. setzt die interne Android-Version auf `versionCode 100` und `versionName 1.0`,
5. erstellt aus `assets/icon.png` alle Android-Launcher- und adaptiven Icons,
6. synchronisiert die Web-Dateien,
7. baut die Debug-APK,
8. stellt sie als Artefakt `Energiezaehler_APK_1_0_MASTER` bereit.

## Installation und Daten

Die App-ID lautet `de.waltercremer.energiezaehler`. Bei einer Installation über eine vorhandene Version mit derselben App-ID bleiben lokale App-Daten normalerweise erhalten, sofern Android die APK als kompatibles Update akzeptiert. Vor einer Deinstallation oder Neuinstallation sollten wichtige Daten dennoch exportiert beziehungsweise gesichert werden.

Falls Android nach einem Iconwechsel noch das alte Symbol anzeigt, kann ein Neustart des Launchers oder Geräts helfen. Eine Deinstallation sollte nur nach vorheriger Datensicherung erfolgen.
