package ch.oliumbi.messaging.data.responses;

public record MessageSummaryResponse(long pending, long processing, long sent, long failed) {
}
