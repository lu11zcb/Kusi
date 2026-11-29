# Música de los juegos

Música instrumental con licencia **CC0 1.0** (dominio público): se puede usar, cambiar y subir al repositorio sin pagar
ni nombrar al autor; igual se nombra aquí para saber de dónde salió. Cada pista se recortó (sin el silencio del
principio y del final), se igualó a -18 LUFS y se pasó a AAC de 96 kbps (`.m4a`) para que pese poco:

    ffmpeg -i original.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-18:TP=-1.5:LRA=11" -ar 44100 -c:a aac -b:a 96k -movflags +faststart pista.m4a

Qué ánimo usa cada una: `kit/reproductor/logica/musica.js` (el prefijo del nombre es el ánimo). La música andina
(arpa cusqueña y sikus) que hubo antes se quitó el 29 de noviembre de 2026.

## FreePD (CC0 1.0)

FreePD.com publicaba música en dominio público; cerró, y su catálogo sigue copiado en
https://a.ocv.me/pub/stuff/music/freepd/ junto con su texto de licencia CC0 1.0.

| Archivo | Ánimo | Tema original |
| --- | --- | --- |
| `tranquila-forest-frolic.m4a` | tranquila | Forest Frolic Loop |
| `tranquila-coy-koi.m4a` | tranquila | Coy Koi |
| `tranquila-painting-room.m4a` | tranquila | Painting Room |
| `tranquila-natural-vibes.m4a` | tranquila | Natural Vibes |
| `alegre-cumbish.m4a` | alegre | Cumbish (aire de cumbia) |
| `alegre-spring-chicken.m4a` | alegre | Spring Chicken |
| `alegre-village-tarantella.m4a` | alegre | Village Tarantella |
| `agua-modern-island-jam.m4a` | agua | Modern Island Jam |
| `agua-windy-old-weather.m4a` | agua | Windy Old Weather |
| `aventura-comic-game-mischief.m4a` | aventura | Comic Game Loop - Mischief |
| `aventura-jungle-mission.m4a` | aventura | Jungle Mission |
| `fiesta-llama-in-pajama.m4a` | fiesta | Llama in Pajama |
| `fiesta-happy-whistling-ukulele.m4a` | fiesta | Happy Whistling Ukulele |

## OpenGameArt (CC0 1.0)

| Archivo | Ánimo | Tema original |
| --- | --- | --- |
| `fiesta-happy-clappy.m4a` | fiesta | «Happy Clappy Loop», de OwlishMedia: https://opengameart.org/content/happy-clappy-loop |
