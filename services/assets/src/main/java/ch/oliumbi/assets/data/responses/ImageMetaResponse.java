package ch.oliumbi.assets.data.responses;

import ch.oliumbi.assets.data.entities.Image;

import java.util.UUID;

/**
 * Public image metadata: only the id and canonical alt text of a visible image.
 * Site servers use it to render meaningful alt attributes without exposing
 * management fields or hidden assets.
 */
public record ImageMetaResponse(UUID id, String alt) {
    public static ImageMetaResponse fromImage(Image image) {
        return new ImageMetaResponse(image.getId(), image.getAlt());
    }
}
