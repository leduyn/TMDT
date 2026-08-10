package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.OsmAddress;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OsmAddressRepository extends JpaRepository<OsmAddress, Long> {

    Optional<OsmAddress> findByOsmId(String osmId);

    @Query(value = "SELECT * FROM osm_address o " +
           "WHERE o.search_text % :query " +
           "AND (:provinceCode IS NULL OR o.province_code = :provinceCode) " +
           "ORDER BY similarity(o.search_text, :query) DESC",
           countQuery = "SELECT count(*) FROM osm_address o " +
                        "WHERE o.search_text % :query " +
                        "AND (:provinceCode IS NULL OR o.province_code = :provinceCode)",
           nativeQuery = true)
    Page<OsmAddress> searchByTrigram(@Param("query") String query,
                                     @Param("provinceCode") Long provinceCode,
                                     Pageable pageable);

    @Query(value = "SELECT * FROM osm_address o " +
           "WHERE o.search_text % :query " +
           "AND (:provinceCode IS NULL OR o.province_code = :provinceCode) " +
           "AND o.latitude IS NOT NULL AND o.longitude IS NOT NULL " +
           "AND o.latitude BETWEEN :minLat AND :maxLat " +
           "AND o.longitude BETWEEN :minLon AND :maxLon " +
           "ORDER BY similarity(o.search_text, :query) DESC",
           countQuery = "SELECT count(*) FROM osm_address o " +
                        "WHERE o.search_text % :query " +
                        "AND (:provinceCode IS NULL OR o.province_code = :provinceCode) " +
                        "AND o.latitude IS NOT NULL AND o.longitude IS NOT NULL " +
                        "AND o.latitude BETWEEN :minLat AND :maxLat " +
                        "AND o.longitude BETWEEN :minLon AND :maxLon",
           nativeQuery = true)
    Page<OsmAddress> searchByTrigramWithBbox(@Param("query") String query,
                                             @Param("provinceCode") Long provinceCode,
                                             @Param("minLat") Double minLat,
                                             @Param("maxLat") Double maxLat,
                                             @Param("minLon") Double minLon,
                                             @Param("maxLon") Double maxLon,
                                             Pageable pageable);

    @Query(value = "SELECT o.* FROM osm_address o " +
           "WHERE o.latitude IS NOT NULL AND o.longitude IS NOT NULL " +
           "AND (:provinceCode IS NULL OR o.province_code = :provinceCode) " +
           "AND (6371 * acos(cos(radians(:lat)) * cos(radians(o.latitude)) * cos(radians(o.longitude) - radians(:lon)) + sin(radians(:lat)) * sin(radians(o.latitude)))) <= :radiusKm " +
           "ORDER BY 6371 * acos(cos(radians(:lat)) * cos(radians(o.latitude)) * cos(radians(o.longitude) - radians(:lon)) + sin(radians(:lat)) * sin(radians(o.latitude)))",
           countQuery = "SELECT count(*) FROM osm_address o " +
                        "WHERE o.latitude IS NOT NULL AND o.longitude IS NOT NULL " +
                        "AND (:provinceCode IS NULL OR o.province_code = :provinceCode) " +
                        "AND (6371 * acos(cos(radians(:lat)) * cos(radians(o.latitude)) * cos(radians(o.longitude) - radians(:lon)) + sin(radians(:lat)) * sin(radians(o.latitude)))) <= :radiusKm",
           nativeQuery = true)
    Page<OsmAddress> searchByLocation(@Param("lat") Double lat,
                                      @Param("lon") Double lon,
                                      @Param("radiusKm") Double radiusKm,
                                      @Param("provinceCode") Long provinceCode,
                                      Pageable pageable);
}
