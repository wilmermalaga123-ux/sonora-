# Sonora — Reproductor de Música

Reproductor de música minimalista con modo oscuro y claro, escáner de archivos de audio del dispositivo, clasificación automática entre música y otros audios (notas de voz, grabaciones), listas de reproducción personalizadas, ecualizador de 5 bandas, volumen independiente del sistema (0%–150%), temporizador de apagado con desvanecimiento suave y controles en pantalla de bloqueo mediante Media Session API.

## Generar el APK automáticamente con GitHub Actions (sin Android Studio)

Este proyecto ya incluye el archivo `.github/workflows/build-apk.yml` y `capacitor.config.json`.

1. Sube este proyecto a un repositorio en **GitHub** (o usa el botón de GitHub en AI Studio).
2. En tu repositorio de GitHub, abre la pestaña **Actions**.
3. Si aún no inició, selecciona **Compilar APK de Android** → **Run workflow**.
4. Espera entre 3 y 5 minutos a que aparezca la marca verde.
5. Entra en la ejecución terminada y en la sección **Artifacts** descarga **Sonora-APK** (dentro viene `app-debug.apk` listo para instalar en tu Android).

## Ejecutar en tu computadora

```bash
npm install
npm run dev
```

Para compilar la versión de producción:

```bash
npm run build
```

## Cómo generar el APK manualmente en Android Studio

```bash
npm install
npm run build
npm install @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7
npx cap add android
npx cap sync
npx cap open android
```

Dentro de Android Studio:
1. Espera a que termine la sincronización de Gradle.
2. Ve al menú **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
3. Tu archivo `.apk` aparecerá en `android/app/build/outputs/apk/debug/app-debug.apk`.
