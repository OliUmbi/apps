package ch.oliumbi.assets.services;

import ch.oliumbi.assets.configurations.AssetsProperties;
import ch.oliumbi.assets.data.entities.Document;
import ch.oliumbi.assets.data.requests.DocumentCreateRequest;
import ch.oliumbi.assets.data.requests.VisibilityRequest;
import ch.oliumbi.assets.data.responses.DocumentResponse;
import ch.oliumbi.assets.domain.AssetContent;
import ch.oliumbi.assets.domain.AssetKind;
import ch.oliumbi.assets.repositories.DocumentRepository;
import ch.oliumbi.assets.services.processing.DocumentProcessor;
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
import java.util.UUID;

@Service
public class DocumentService {
    private final DocumentRepository documents;
    private final BlobStorage storage;
    private final AssetsProperties properties;
    private final TransactionTemplate transactions;
    private final AssetDeletionService deletion;

    public DocumentService(DocumentRepository documents, BlobStorage storage, AssetsProperties properties,
                           TransactionTemplate transactions, AssetDeletionService deletion) {
        this.documents = documents;
        this.storage = storage;
        this.properties = properties;
        this.transactions = transactions;
        this.deletion = deletion;
    }

    public DocumentResponse create(String site, DocumentCreateRequest request, MultipartFile file) throws IOException {
        // The multipart size is known before the copy; the streaming cap in storage stays as defense in depth.
        if (file.getSize() > properties.documentMaxBytes()) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "Upload exceeds the size limit");
        }
        var id = UUID.randomUUID();
        try (var upload = storage.stage(id)) {
            var input = storage.upload(upload, file.getInputStream(), properties.documentMaxBytes());
            var stored = DocumentProcessor.process(input);
            var document = new Document(id, site, request.visible(), request.slug(), stored.bytes(), stored.checksum());
            storage.publish(upload, AssetKind.DOCUMENT);
            // Keep published files until cleanup can reconcile the database if commit fails.
            return transactions.execute(status -> DocumentResponse.fromDocument(documents.saveAndFlush(document)));
        }
    }

    @Transactional(readOnly = true)
    public Page<DocumentResponse> list(String site, Boolean visible, Pageable pageable) {
        var page = visible == null ? documents.findBySite(site, pageable) : documents.findBySiteAndVisible(site, visible, pageable);
        return page.map(DocumentResponse::fromDocument);
    }

    @Transactional(readOnly = true)
    public DocumentResponse get(UUID id, String site) {
        return DocumentResponse.fromDocument(documents.findByIdAndSite(id, site)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
    }

    @Transactional(readOnly = true)
    public AssetContent content(UUID id, String site) {
        return content(documents.findByIdAndSite(id, site).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
    }

    // Public document reads resolve only visible rows; hidden or unknown ids are 404.
    @Transactional(readOnly = true)
    public AssetContent publicContent(UUID id) {
        return content(documents.findByIdAndVisibleTrue(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
    }

    private AssetContent content(Document document) {
        var path = storage.file(AssetKind.DOCUMENT, document.getId(), DocumentProcessor.FILE_KEY);
        return new AssetContent(path, DocumentProcessor.CONTENT_TYPE,
                document.getByteCount(), document.getChecksum(), document.getFilename());
    }

    @Transactional
    public DocumentResponse visibility(UUID id, String site, VisibilityRequest request) {
        var document = documents.findLockedByIdAndSite(id, site).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        document.setVisible(request.visible());
        documents.flush();
        return DocumentResponse.fromDocument(document);
    }

    public void delete(UUID id, String site) {
        deletion.delete(AssetKind.DOCUMENT, id, () -> {
            // An unknown id and a row owned by another site both surface as 404, consistent with get().
            var asset = documents.findLockedByIdAndSite(id, site)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
            documents.delete(asset);
        });
    }
}
