package ch.oliumbi.messaging.services;

import ch.oliumbi.messaging.data.responses.MessageAttemptResponse;
import ch.oliumbi.messaging.data.responses.MessageDetailResponse;
import ch.oliumbi.messaging.data.responses.MessageResponse;
import ch.oliumbi.messaging.data.responses.MessageSummaryResponse;
import ch.oliumbi.messaging.domain.MessageStatus;
import ch.oliumbi.messaging.repositories.MessageAttemptRepository;
import ch.oliumbi.messaging.repositories.MessageRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class MessageService {

    private final MessageRepository messages;
    private final MessageAttemptRepository attempts;

    public MessageService(MessageRepository messages, MessageAttemptRepository attempts) {
        this.messages = messages;
        this.attempts = attempts;
    }

    public Page<MessageResponse> history(String status, UUID correlationId, Pageable pageable) {
        MessageStatus requestedStatus = parseStatus(status);
        if (status != null && requestedStatus == null) return Page.empty(pageable);
        Page<ch.oliumbi.messaging.data.entities.Message> page;
        if (correlationId != null) {
            page = requestedStatus == null
                    ? messages.findByCorrelationId(correlationId, pageable)
                    : messages.findByCorrelationIdAndStatus(correlationId, requestedStatus, pageable);
        } else {
            page = requestedStatus == null
                    ? messages.findAll(pageable)
                    : messages.findByStatus(requestedStatus, pageable);
        }
        return page.map(MessageResponse::fromMessage);
    }

    public MessageSummaryResponse summary(UUID correlationId) {
        return new MessageSummaryResponse(
                messages.countByCorrelationIdAndStatus(correlationId, MessageStatus.PENDING),
                messages.countByCorrelationIdAndStatus(correlationId, MessageStatus.PROCESSING),
                messages.countByCorrelationIdAndStatus(correlationId, MessageStatus.SENT),
                messages.countByCorrelationIdAndStatus(correlationId, MessageStatus.FAILED));
    }

    public MessageDetailResponse get(UUID id) {
        var message = messages.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var history = attempts.findByMessageIdOrderByAttemptNumber(id).stream()
                .map(MessageAttemptResponse::fromAttempt).toList();
        return new MessageDetailResponse(MessageResponse.fromMessage(message), history);
    }

    private static MessageStatus parseStatus(String status) {
        if (status == null) return null;
        try {
            return MessageStatus.valueOf(status.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }
}
