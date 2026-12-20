package ch.oliumbi.assets.controllers;

import ch.oliumbi.assets.data.requests.ImageAltRequest;
import ch.oliumbi.assets.data.requests.ImageCreateRequest;
import ch.oliumbi.assets.data.requests.VisibilityRequest;
import ch.oliumbi.assets.data.responses.ImageDetailResponse;
import ch.oliumbi.assets.data.responses.ImageMetaResponse;
import ch.oliumbi.assets.data.responses.ImageResponse;
import ch.oliumbi.assets.services.ImageService;
import ch.oliumbi.shared.security.BearerTokenVerifier;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PagedModel;
import org.springframework.data.web.SortDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@RestController
public class ImageController {
    private final ImageService service;
    private final BearerTokenVerifier authorization;
    private final ContentResponse contentResponse;

    public ImageController(ImageService service, BearerTokenVerifier authorization, ContentResponse contentResponse) {
        this.service = service;
        this.authorization = authorization;
        this.contentResponse = contentResponse;
    }

    @GetMapping("/images/{id}")
    @SecurityRequirements
    public ResponseEntity<Resource> publicContent(@PathVariable UUID id,
                                                  @RequestParam(defaultValue = "xl") String size, WebRequest webRequest) {
        return contentResponse.create(service.content(id, null, size), false, webRequest);
    }

    @GetMapping("/image-meta")
    @SecurityRequirements
    public List<ImageMetaResponse> publicMeta(@RequestParam("ids") List<UUID> ids) {
        return service.meta(ids);
    }

    @GetMapping("/internal/images")
    public PagedModel<ImageResponse> list(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token,
                                          @RequestParam @NotBlank @Size(max = 100) String site,
                                          @RequestParam(required = false) Boolean visible,
                                          @RequestParam(required = false) @Size(max = 240) String search,
                                          @SortDefault(sort = {"createdAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable) {
        authorization.requireValid(token);
        return new PagedModel<>(service.list(site, visible, search, pageable));
    }

    @PostMapping(value = "/internal/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ImageDetailResponse create(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token,
                                      @RequestParam @NotBlank @Size(max = 100) String site,
                                      @Valid @RequestPart("metadata") ImageCreateRequest metadata,
                                      @RequestPart("file") MultipartFile file) throws IOException {
        authorization.requireValid(token);
        return service.create(site, metadata, file);
    }

    @GetMapping("/internal/images/{id}")
    public ImageDetailResponse get(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token, @PathVariable UUID id,
                                   @RequestParam @NotBlank @Size(max = 100) String site) {
        authorization.requireValid(token);
        return service.get(id, site);
    }

    @GetMapping("/internal/images/{id}/content")
    public ResponseEntity<Resource> content(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token,
                                            @PathVariable UUID id, @RequestParam @NotBlank @Size(max = 100) String site,
                                            @RequestParam(defaultValue = "xl") String size, WebRequest webRequest) {
        authorization.requireValid(token);
        return contentResponse.create(service.content(id, site, size), true, webRequest);
    }

    @PatchMapping("/internal/images/{id}/visibility")
    public ImageResponse visibility(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token,
                                    @PathVariable UUID id, @RequestParam @NotBlank @Size(max = 100) String site,
                                    @Valid @RequestBody VisibilityRequest request) {
        authorization.requireValid(token);
        return service.visibility(id, site, request);
    }

    @PatchMapping("/internal/images/{id}")
    public ImageResponse alt(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token,
                             @PathVariable UUID id, @RequestParam @NotBlank @Size(max = 100) String site,
                             @Valid @RequestBody ImageAltRequest request) {
        authorization.requireValid(token);
        return service.alt(id, site, request);
    }

    @DeleteMapping("/internal/images/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token, @PathVariable UUID id,
                       @RequestParam @NotBlank @Size(max = 100) String site) {
        authorization.requireValid(token);
        service.delete(id, site);
    }
}
