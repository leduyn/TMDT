package com.anhtin.tmdt.backend.modules.region.controller;

import com.anhtin.tmdt.backend.modules.region.dto.*;
import com.anhtin.tmdt.backend.modules.region.service.AddressService;
import com.anhtin.tmdt.backend.modules.region.service.GeoJsonSuggestionService;
import com.anhtin.tmdt.backend.modules.region.service.OsmAddressSearchService;
import com.anhtin.tmdt.backend.modules.region.service.AddressEnrichmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/address")
@CrossOrigin(origins = "*")
public class AddressController {

    @Autowired
    private AddressService addressService;

    @GetMapping("/convert")
    public AddressConvertResponse convert(
            @RequestParam String address,
            @RequestParam(defaultValue = "LEGACY_TO_CURRENT") String direction) {
        AddressConvertRequest request = new AddressConvertRequest(address, direction);
        return addressService.convert(request);
    }

    @GetMapping("/search")
    public List<AddressSearchResponse> search(@RequestParam String q) {
        return addressService.search(q);
    }

    @GetMapping("/autocomplete")
    public List<AddressSearchResponse> autocomplete(
            @RequestParam String q,
            @RequestParam(required = false) Long provinceCode) {
        return addressService.autocomplete(q, provinceCode);
    }

    @GetMapping("/current/provinces")
    public List<CurrentRegionDTO> getCurrentProvinces() {
        return addressService.getCurrentProvinces();
    }

    @GetMapping("/current/wards")
    public List<CurrentRegionDTO> getCurrentWards(@RequestParam Long provinceCode) {
        return addressService.getCurrentWardsByProvince(provinceCode);
    }

    @GetMapping("/legacy/provinces")
    public List<LegacyRegionDTO> getLegacyProvinces() {
        return addressService.getLegacyProvinces();
    }

    @GetMapping("/legacy/districts")
    public List<LegacyRegionDTO> getLegacyDistricts(@RequestParam Long provinceCode) {
        return addressService.getLegacyDistricts(provinceCode);
    }

    @GetMapping("/legacy/wards")
    public List<LegacyRegionDTO> getLegacyWards(@RequestParam Long districtCode) {
        return addressService.getLegacyWards(districtCode);
    }

    @Autowired
    private com.anhtin.tmdt.backend.modules.region.service.MasterAddressService masterAddressService;

    @Autowired
    private GeoJsonSuggestionService geoJsonSuggestionService;

    @Autowired
    private OsmAddressSearchService osmAddressSearchService;

    @Autowired
    private AddressEnrichmentService addressEnrichmentService;

    @GetMapping("/suggest-all")
    public List<UnifiedSuggestionDTO> suggestAll(
            @RequestParam String q,
            @RequestParam(defaultValue = "15") int limit) {
        List<UnifiedSuggestionDTO> results = new ArrayList<>();

        // 1. Search from addresses table
        List<AddressDTO> addressResults = masterAddressService.suggestAddresses(q, null, null);
        for (AddressDTO a : addressResults) {
            UnifiedSuggestionDTO dto = new UnifiedSuggestionDTO();
            dto.setId(a.getId());
            dto.setFullAddress(a.getFullAddress());
            dto.setStreetAddress(a.getStreetAddress());
            dto.setWardName(a.getWardName());
            dto.setWardCode(a.getWardCode());
            dto.setDistrictName(a.getDistrictName());
            dto.setDistrictCode(a.getDistrictCode());
            dto.setProvinceName(a.getProvinceName());
            dto.setProvinceCode(a.getProvinceCode());
            dto.setLatitude(a.getLatitude());
            dto.setLongitude(a.getLongitude());
            dto.setSource("address");
            results.add(dto);
        }

        // 2. Search from GeoJSON
        int remaining = limit - results.size();
        if (remaining > 0) {
            List<GeoJsonSuggestionDTO> geoResults = geoJsonSuggestionService.suggest(q, remaining);
            for (GeoJsonSuggestionDTO g : geoResults) {
                UnifiedSuggestionDTO dto = new UnifiedSuggestionDTO();
                dto.setFullAddress(g.getFullAddress());
                dto.setStreetAddress(g.getStreetAddress());
                dto.setLatitude(g.getLatitude());
                dto.setLongitude(g.getLongitude());
                dto.setName(g.getName());
                dto.setProvinceName(g.getCity());
                dto.setHousenumber(g.getHousenumber());
                dto.setStreet(g.getStreet());
                dto.setSubdistrict(g.getSubdistrict());
                dto.setDistrict(g.getDistrict());
                dto.setStructuredAddress(g.getStructuredAddress());
                dto.setSource("geojson");
                results.add(dto);
            }
        }

        return results;
    }

    @GetMapping("/suggestions")
    public List<AddressDTO> suggestAddresses(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long provinceCode,
            @RequestParam(required = false) Long wardCode) {
        return masterAddressService.suggestAddresses(q, provinceCode, wardCode);
    }

    @PostMapping("/save")
    public AddressDTO saveAddress(@RequestBody AddressDTO addressDTO) {
        return masterAddressService.saveAddress(addressDTO);
    }

    @PostMapping("/map-to-entity")
    public AddressDTO mapAddressToEntity(@RequestBody EntityAddressMappingRequest request) {
        return masterAddressService.mapAddressToEntity(request);
    }

    @GetMapping("/customer/{customerId}")
    public List<AddressDTO> getCustomerAddresses(@PathVariable Long customerId) {
        return masterAddressService.getCustomerAddresses(customerId);
    }

    @GetMapping("/agency/{agencyId}")
    public List<AddressDTO> getAgencyAddresses(@PathVariable Long agencyId) {
        return masterAddressService.getAgencyAddresses(agencyId);
    }

    @GetMapping("/geojson-status")
    public Map<String, Object> getGeoJsonStatus() {
        return geoJsonSuggestionService.getStatus();
    }

    @PostMapping("/enrich")
    public AddressEnrichResult enrich(@RequestBody AddressEnrichRequest request) {
        return addressEnrichmentService.enrich(request);
    }

    @GetMapping("/osm-suggestions")
    public Page<OsmSuggestionDTO> osmSuggestions(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long provinceCode,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lon,
            @RequestParam(required = false) Double radius,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PageRequest pageable = PageRequest.of(page, size);

        if (lat != null && lon != null && radius != null && radius > 0) {
            return osmAddressSearchService.searchByTextAndLocation(q, provinceCode, lat, lon, radius, pageable);
        }
        return osmAddressSearchService.searchByText(q, provinceCode, pageable);
    }
}
