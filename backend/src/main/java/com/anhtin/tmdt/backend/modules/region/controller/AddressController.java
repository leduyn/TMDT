package com.anhtin.tmdt.backend.modules.region.controller;

import com.anhtin.tmdt.backend.modules.region.dto.*;
import com.anhtin.tmdt.backend.modules.region.service.AddressService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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
}
