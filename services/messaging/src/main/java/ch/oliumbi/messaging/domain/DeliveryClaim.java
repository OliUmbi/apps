package ch.oliumbi.messaging.domain;

import java.util.UUID;

public record DeliveryClaim(
        UUID messageId,
        int attempt,
        String site,
        String type,
        String sender,
        String recipient,
        String replyTo,
        String subject,
        String text,
        String html,
        String listUnsubscribe) {

    public DeliveryClaim(UUID messageId, int attempt, String site, String type, String sender,
                         String recipient, String replyTo, String subject, String text, String html) {
        this(messageId, attempt, site, type, sender, recipient, replyTo, subject, text, html, null);
    }
}
