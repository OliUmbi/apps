package ch.oliumbi.assets.data.requests;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ImageAltRequest(@NotNull @Size(max = 300) String alt) {
}
