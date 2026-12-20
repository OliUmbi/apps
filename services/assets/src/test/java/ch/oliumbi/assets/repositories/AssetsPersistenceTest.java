package ch.oliumbi.assets.repositories;

import ch.oliumbi.assets.data.entities.Document;
import ch.oliumbi.assets.data.entities.Image;
import ch.oliumbi.assets.domain.ImageFormat;
import ch.oliumbi.assets.domain.ImageRendition;
import ch.oliumbi.assets.domain.ImageSize;
import ch.oliumbi.assets.domain.StoredFile;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The narrow PostgreSQL suite for assets: the visibility queries and the
 * image/variant cascade, with {@code ddl-auto=validate} proving the entity
 * mapping against the migrated schema at context startup.
 *
 * Disabled without {@code STUDIO_TEST_ADMIN_URL}; CI migrates a database and
 * sets it (see documentation/development/verification.md).
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@EnabledIfEnvironmentVariable(named = "STUDIO_TEST_ADMIN_URL", matches = ".+")
class AssetsPersistenceTest {

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        TestDatabase.register(registry);
    }

    @Autowired
    private ImageRepository images;

    @Autowired
    private ImageVariantRepository variants;

    @Autowired
    private DocumentRepository documents;

    private final PageRequest page = PageRequest.of(0, 20);

    @Test
    void publicImageReadsSeeOnlyVisibleRowsWhileSiteReadsSeeAll() {
        var visible = UUID.randomUUID();
        var hidden = UUID.randomUUID();
        images.saveAndFlush(new Image(visible, "zelglihof", true));
        images.saveAndFlush(new Image(hidden, "zelglihof", false));

        assertThat(images.findByIdAndVisibleTrue(visible)).isPresent();
        assertThat(images.findByIdAndVisibleTrue(hidden)).isEmpty();
        assertThat(images.findByIdAndSite(hidden, "zelglihof")).isPresent();
        assertThat(images.findBySite("zelglihof", page)).hasSize(2);
        assertThat(images.findBySiteAndVisible("zelglihof", true, page))
                .singleElement().extracting(Image::getId).isEqualTo(visible);
    }

    @Test
    void altTextIsStoredAndSearchableWithinTheSite() {
        var described = UUID.randomUUID();
        var otherSite = UUID.randomUUID();
        images.saveAndFlush(new Image(described, "zelglihof", true, "Hof im Abendlicht"));
        images.saveAndFlush(new Image(otherSite, "unclet", true, "Hof im Abendlicht"));

        assertThat(images.findBySiteAndAltContainingIgnoreCase("zelglihof", "abend", page))
                .singleElement().extracting(Image::getId).isEqualTo(described);
        assertThat(images.findByIdInAndVisibleTrue(java.util.List.of(described, otherSite)))
                .hasSize(2);
    }

    @Test
    void variantsPersistWithTheirImageAndDisappearWithIt() {
        var id = UUID.randomUUID();
        var image = new Image(id, "zelglihof", true);
        image.addVariant(new ImageRendition(ImageSize.XL, ImageFormat.JPEG, 4, 2,
                new StoredFile("xl.jpg", "image/jpeg", 3, "abc")));
        // Image assigns its id itself, so save() merges and returns the managed copy.
        var saved = images.saveAndFlush(image);

        assertThat(variants.findByImageIdAndSize(id, ImageSize.XL)).isPresent();

        images.delete(saved);
        images.flush();

        assertThat(variants.findByImageIdAndSize(id, ImageSize.XL)).isEmpty();
    }

    @Test
    void documentsCanBeFilteredByVisibility() {
        documents.saveAndFlush(new Document(UUID.randomUUID(), "zelglihof", false, "hidden-doc", 3, "abc"));

        assertThat(documents.findBySiteAndVisible("zelglihof", false, page))
                .singleElement().extracting(Document::getSlug).isEqualTo("hidden-doc");
    }
}
