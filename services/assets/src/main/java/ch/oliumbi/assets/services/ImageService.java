package ch.oliumbi.assets.services;

import ch.oliumbi.assets.configurations.ImageProperties;
import ch.oliumbi.assets.data.entities.Image;
import ch.oliumbi.assets.data.requests.ImageAltRequest;
import ch.oliumbi.assets.data.requests.ImageCreateRequest;
import ch.oliumbi.assets.data.requests.VisibilityRequest;
import ch.oliumbi.assets.data.responses.ImageDetailResponse;
import ch.oliumbi.assets.data.responses.ImageMetaResponse;
import ch.oliumbi.assets.data.responses.ImageResponse;
import ch.oliumbi.assets.domain.AssetContent;
import ch.oliumbi.assets.domain.AssetKind;
import ch.oliumbi.assets.domain.ImageSize;
import ch.oliumbi.assets.repositories.ImageRepository;
import ch.oliumbi.assets.repositories.ImageVariantRepository;
import ch.oliumbi.assets.services.processing.ImageProcessor;
import ch.oliumbi.assets.services.storage.BlobStorage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

@Service
public class ImageService {
    private static final int META_ID_LIMIT = 100;
    private final ImageRepository images;
    private final ImageVariantRepository variants;
    private final BlobStorage storage;
    private final ImageProcessor processor;
    private final ImageProperties properties;
    private final TransactionTemplate transactions;
    private final AssetDeletionService deletion;

    public ImageService(ImageRepository images, ImageVariantRepository variants, BlobStorage storage,
                        ImageProcessor processor, ImageProperties properties, TransactionTemplate transactions,
                        AssetDeletionService deletion) {
        this.images = images;
        this.variants = variants;
        this.storage = storage;
        this.processor = processor;
        this.properties = properties;
        this.transactions = transactions;
        this.deletion = deletion;
    }

    public ImageDetailResponse create(String site, ImageCreateRequest request, MultipartFile file) throws IOException {
        // The multipart size is known before the copy; the streaming cap in storage stays as defense in depth.
        if (file.getSize() > properties.maxBytes()) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "Upload exceeds the size limit");
        }
        var id = UUID.randomUUID();
        try (var upload = storage.stage(id)) {
            var input = storage.upload(upload, file.getInputStream(), properties.maxBytes());
            var renditions = processor.process(input, upload.directory());
            var image = new Image(id, site, request.visible(), request.alt());
            renditions.forEach(image::addVariant);
            storage.publish(upload, AssetKind.IMAGE);
            // Keep published files until cleanup can reconcile the database if commit fails.
            return transactions.execute(status -> ImageDetailResponse.fromImage(images.saveAndFlush(image)));
        }
    }

    @Transactional(readOnly = true)
    public Page<ImageResponse> list(String site, Boolean visible, String search, Pageable pageable) {
        var term = search == null ? "" : search.trim();
        Page<Image> page;
        if (!term.isEmpty()) {
            page = visible == null
                    ? images.findBySiteAndAltContainingIgnoreCase(site, term, pageable)
                    : images.findBySiteAndVisibleAndAltContainingIgnoreCase(site, visible, term, pageable);
        } else {
            page = visible == null ? images.findBySite(site, pageable) : images.findBySiteAndVisible(site, visible, pageable);
        }
        return page.map(ImageResponse::fromImage);
    }

    @Transactional(readOnly = true)
    public ImageDetailResponse get(UUID id, String site) {
        return ImageDetailResponse.fromImage(images.findByIdAndSite(id, site)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
    }

    // Public alt lookup for the linked-content renderers: only visible images
    // resolve, unknown/hidden ids are simply absent, and the input is bounded.
    @Transactional(readOnly = true)
    public List<ImageMetaResponse> meta(List<UUID> ids) {
        var unique = new LinkedHashSet<UUID>();
        for (var id : ids) {
            if (id != null) unique.add(id);
            if (unique.size() == META_ID_LIMIT) break;
        }
        if (unique.isEmpty()) return List.of();
        return images.findByIdInAndVisibleTrue(List.copyOf(unique)).stream().map(ImageMetaResponse::fromImage).toList();
    }

    @Transactional(readOnly = true)
    public AssetContent content(UUID id, String site, String size) {
        boolean internal = site != null;
        var image = (internal ? images.findByIdAndSite(id, site) : images.findByIdAndVisibleTrue(id))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var variant = variants.findByImageIdAndSize(image.getId(), ImageSize.parse(size, internal))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Variant is unavailable"));
        return new AssetContent(storage.file(AssetKind.IMAGE, id, variant.getFileKey()), variant.getFormat().contentType(),
                variant.getByteCount(), variant.getChecksum(), null);
    }

    @Transactional
    public ImageResponse visibility(UUID id, String site, VisibilityRequest request) {
        var image = images.findLockedByIdAndSite(id, site)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        image.setVisible(request.visible());
        images.flush();
        return ImageResponse.fromImage(image);
    }

    @Transactional
    public ImageResponse alt(UUID id, String site, ImageAltRequest request) {
        var image = images.findLockedByIdAndSite(id, site)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        image.setAlt(request.alt().trim());
        images.flush();
        return ImageResponse.fromImage(image);
    }

    public void delete(UUID id, String site) {
        deletion.delete(AssetKind.IMAGE, id, () -> {
            // An unknown id and a row owned by another site both surface as 404, consistent with get().
            var asset = images.findLockedByIdAndSite(id, site)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
            images.delete(asset);
        });
    }
}
