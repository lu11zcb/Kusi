package pe.kusi.edu.service;

import com.google.auth.oauth2.ServiceAccountCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.AndroidConfig;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.MessagingErrorCode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

@Component
public class NotificadorFirebase {
    private static final Logger LOG = LoggerFactory.getLogger(NotificadorFirebase.class);
    private final String ruta;
    private FirebaseMessaging mensajeria;

    public NotificadorFirebase(@Value("${FIREBASE_CREDENCIALES:}") String ruta) {
        this.ruta = ruta;
    }

    public boolean habilitado() {
        if (!ruta.isBlank()) return true;
        LOG.info("Aviso de juego omitido: falta FIREBASE_CREDENCIALES.");
        return false;
    }

    private synchronized FirebaseMessaging mensajeria() throws IOException {
        if (mensajeria == null) {
            try (var archivo = Files.newInputStream(Path.of(ruta))) {
                FirebaseOptions opciones = FirebaseOptions.builder()
                        .setCredentials(ServiceAccountCredentials.fromStream(archivo))
                        .setConnectTimeout(5000).setReadTimeout(5000).build();
                mensajeria = FirebaseMessaging.getInstance(FirebaseApp.initializeApp(opciones, "kusi-notificaciones"));
            }
        }
        return mensajeria;
    }

    /** False indica que Firebase retiró este token y se puede borrar del registro. */
    public boolean enviar(String token, UUID juego, String titulo) {
        try {
            mensajeria().send(Message.builder().setToken(token)
                    .putData("juego_id", juego.toString()).putData("titulo", titulo)
                    .setAndroidConfig(AndroidConfig.builder().setPriority(AndroidConfig.Priority.HIGH).build())
                    .build());
        } catch (FirebaseMessagingException error) {
            if (error.getMessagingErrorCode() == MessagingErrorCode.UNREGISTERED) return false;
            LOG.warn("Firebase rechazó un aviso de juego ({})", error.getMessagingErrorCode());
        } catch (IOException | RuntimeException error) {
            LOG.warn("No se pudo preparar el envío a Firebase ({})", error.getClass().getSimpleName());
        }
        return true;
    }
}
