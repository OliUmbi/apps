package ch.oliumbi.assets.repositories;

import ch.oliumbi.assets.data.entities.Image;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ImageRepository extends JpaRepository<Image, UUID> {
    Page<Image> findBySite(String site, Pageable pageable);

    Page<Image> findBySiteAndVisible(String site, boolean visible, Pageable pageable);

    Page<Image> findBySiteAndAltContainingIgnoreCase(String site, String alt, Pageable pageable);

    Page<Image> findBySiteAndVisibleAndAltContainingIgnoreCase(String site, boolean visible, String alt, Pageable pageable);

    Optional<Image> findByIdAndSite(UUID id, String site);

    Optional<Image> findByIdAndVisibleTrue(UUID id);

    List<Image> findByIdInAndVisibleTrue(Collection<UUID> ids);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Image> findLockedByIdAndSite(UUID id, String site);

}
