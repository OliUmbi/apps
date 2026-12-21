package ch.oliumbi.messaging.configurations;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class MessagingPropertiesTest {

    @Test
    void applicationYamlConfiguresBothMailboxesUnderMessaging() throws IOException {
        var environment = new StandardEnvironment();
        environment.getPropertySources().addFirst(new MapPropertySource("mail", Map.ofEntries(
                Map.entry("MESSAGING_SMTP_HOST", "smtp.example.test"),
                Map.entry("MESSAGING_SMTP_PORT", "587"),
                Map.entry("MESSAGING_SMTP_USERNAME", "root@oliumbi.ch"),
                Map.entry("MESSAGING_SMTP_PASSWORD", "secret"),
                Map.entry("MESSAGING_SMTP_AUTH", "true"),
                Map.entry("MESSAGING_SMTP_TLS", "true"),
                Map.entry("MESSAGING_SMTP_TLS_REQUIRED", "true"),
                Map.entry("MESSAGING_SENDER_EMAIL", "root@oliumbi.ch"),
                Map.entry("MESSAGING_NEWSLETTER_SMTP_HOST", "smtp.example.test"),
                Map.entry("MESSAGING_NEWSLETTER_SMTP_PORT", "587"),
                Map.entry("MESSAGING_NEWSLETTER_SMTP_USERNAME", "newsletter@zelglihof-maegenwil.ch"),
                Map.entry("MESSAGING_NEWSLETTER_SMTP_PASSWORD", "secret"),
                Map.entry("MESSAGING_NEWSLETTER_SMTP_AUTH", "true"),
                Map.entry("MESSAGING_NEWSLETTER_SMTP_TLS", "true"),
                Map.entry("MESSAGING_NEWSLETTER_SMTP_TLS_REQUIRED", "true"),
                Map.entry("MESSAGING_NEWSLETTER_SENDER_EMAIL", "newsletter@zelglihof-maegenwil.ch"))));
        var loader = new YamlPropertySourceLoader();
        for (var source : loader.load("application", new ClassPathResource("application.yaml"))) {
            environment.getPropertySources().addLast(source);
        }

        var properties = Binder.get(environment)
                .bind("messaging", MessagingProperties.class)
                .orElseThrow(IllegalStateException::new);

        assertThat(properties.mailboxes()).containsOnlyKeys("default", "zelglihof-newsletter");
        assertThat(properties.mailboxes().get("default").sender()).isEqualTo("root@oliumbi.ch");
        assertThat(properties.mailboxes().get("zelglihof-newsletter").sender())
                .isEqualTo("newsletter@zelglihof-maegenwil.ch");
    }
}
