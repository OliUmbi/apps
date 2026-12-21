package ch.oliumbi.messaging.configurations;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.util.Map;

@Validated
@ConfigurationProperties("messaging")
public record MessagingProperties(
        @NotBlank String authorizationToken,
        Map<String, Mailbox> mailboxes) {

    public record Mailbox(
            @NotBlank String host,
            int port,
            String username,
            String password,
            boolean auth,
            boolean tls,
            boolean tlsRequired,
            @NotBlank String sender) {
    }
}
