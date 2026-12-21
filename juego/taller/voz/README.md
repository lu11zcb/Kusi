# La voz de Kusi

Kusi no habla en vivo: el taller graba cada frase una sola vez y el juego
reproduce el audio. Así suena igual en cualquier celular o navegador, sin
instalar nada.

| Archivo | Qué es |
| --- | --- |
| `referencia/voz-kusi.wav` | La muestra de la voz de Kusi (13 segundos). El motor la imita. |
| `referencia/voz-kusi.txt` | Lo que se dice en la muestra, escrito a mano. |
| `referencia/modelo.txt` | El modelo de voz. Se descarga solo la primera vez (varios gigabytes). |
| `decir.py` | El motor: convierte una lista de frases en audio con la muestra. |
| `requisitos.txt` | Los paquetes de Python del motor, con sus versiones. |

## Prepararla

Necesita una Mac con chip de Apple y Python 3.11. Desde `juego/`:

```bash
python3.11 -m venv taller/voz/.entorno
taller/voz/.entorno/bin/pip install -r taller/voz/requisitos.txt
```

La carpeta `.entorno/` no se sube al repositorio. Con ella lista, el taller
graba solo la voz de cada juego nuevo al terminarlo
([trabajador/voz.js](../trabajador/voz.js)), y el juego la usa en el panel y
en la app.

Sin el entorno, o en Windows o Linux, el juego nuevo funciona igual, pero Kusi
habla con la voz del navegador. Los juegos modelo siempre tienen su voz: sus
frases ya grabadas están en la carpeta `voz/` de cada uno.
