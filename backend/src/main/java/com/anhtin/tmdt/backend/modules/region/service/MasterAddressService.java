package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyAddressMapping;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyAddressMappingRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.entity.CustomerAddressMapping;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerAddressMappingRepository;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.region.dto.AddressDTO;
import com.anhtin.tmdt.backend.modules.region.dto.EntityAddressMappingRequest;
import com.anhtin.tmdt.backend.modules.region.entity.Address;
import com.anhtin.tmdt.backend.modules.region.engine.AddressNormalizer;
import com.anhtin.tmdt.backend.modules.region.repository.AddressRepository;
import com.anhtin.tmdt.backend.modules.transporter.entity.Transporter;
import com.anhtin.tmdt.backend.modules.transporter.repository.TransporterRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class MasterAddressService {

    @Autowired private AddressRepository addressRepository;
    @Autowired private CustomerRepository customerRepository;
    @Autowired private CustomerAddressMappingRepository customerAddressMappingRepository;
    @Autowired private AgencyRepository agencyRepository;
    @Autowired private AgencyAddressMappingRepository agencyAddressMappingRepository;
    @Autowired private TransporterRepository transporterRepository;
    @Autowired private AddressNormalizer normalizer;

    @Transactional
    public Address findOrCreateAddress(AddressDTO dto) {
        String fullAddress = dto.getFullAddress() != null ? dto.getFullAddress().trim() : "";
        if (fullAddress.isEmpty()) {
            throw new IllegalArgumentException("Full address cannot be empty");
        }

        return addressRepository.findByFullAddress(fullAddress)
                .orElseGet(() -> {
                    Address addr = new Address();
                    addr.setFullAddress(fullAddress);
                    addr.setStreetAddress(dto.getStreetAddress());
                    addr.setWardName(dto.getWardName());
                    addr.setWardCode(dto.getWardCode());
                    addr.setDistrictName(dto.getDistrictName());
                    addr.setDistrictCode(dto.getDistrictCode());
                    addr.setProvinceName(dto.getProvinceName());
                    addr.setProvinceCode(dto.getProvinceCode());
                    addr.setLegacyFullAddress(dto.getLegacyFullAddress());
                    addr.setLegacyWardName(dto.getLegacyWardName());
                    addr.setLegacyWardCode(dto.getLegacyWardCode());
                    addr.setLegacyDistrictName(dto.getLegacyDistrictName());
                    addr.setLegacyDistrictCode(dto.getLegacyDistrictCode());
                    addr.setLegacyProvinceName(dto.getLegacyProvinceName());
                    addr.setLegacyProvinceCode(dto.getLegacyProvinceCode());
                    addr.setLatitude(dto.getLatitude());
                    addr.setLongitude(dto.getLongitude());
                    addr.setSearchText(normalizer.removeDiacritics(fullAddress).toLowerCase());
                    return addressRepository.save(addr);
                });
    }

    @Transactional
    public AddressDTO saveAddress(AddressDTO dto) {
        Address address = findOrCreateAddress(dto);
        return mapToDTO(address);
    }

    public List<AddressDTO> suggestAddresses(String query, Long provinceCode, Long wardCode) {
        String unaccented = query != null ? normalizer.removeDiacritics(query.trim()).toLowerCase() : "";
        List<Address> addresses = addressRepository.suggestAddresses(unaccented, provinceCode, wardCode, PageRequest.of(0, 10));
        return addresses.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Transactional
    public AddressDTO mapAddressToEntity(EntityAddressMappingRequest req) {
        Address address;
        if (req.getAddressId() != null) {
            address = addressRepository.findById(req.getAddressId())
                    .orElseThrow(() -> new RuntimeException("Address not found with id " + req.getAddressId()));
        } else {
            AddressDTO dto = new AddressDTO();
            dto.setFullAddress(req.getFullAddress());
            dto.setStreetAddress(req.getStreetAddress());
            dto.setWardName(req.getWardName());
            dto.setWardCode(req.getWardCode());
            dto.setDistrictName(req.getDistrictName());
            dto.setDistrictCode(req.getDistrictCode());
            dto.setProvinceName(req.getProvinceName());
            dto.setProvinceCode(req.getProvinceCode());
            dto.setLegacyFullAddress(req.getLegacyFullAddress());
            dto.setLegacyWardName(req.getLegacyWardName());
            dto.setLegacyWardCode(req.getLegacyWardCode());
            dto.setLegacyDistrictName(req.getLegacyDistrictName());
            dto.setLegacyDistrictCode(req.getLegacyDistrictCode());
            dto.setLegacyProvinceName(req.getLegacyProvinceName());
            dto.setLegacyProvinceCode(req.getLegacyProvinceCode());
            dto.setLatitude(req.getLatitude());
            dto.setLongitude(req.getLongitude());
            address = findOrCreateAddress(dto);
        }

        String entityType = req.getEntityType() != null ? req.getEntityType().toUpperCase() : "CUSTOMER";

        if ("CUSTOMER".equals(entityType)) {
            Customer customer = customerRepository.findById(req.getEntityId())
                    .orElseThrow(() -> new RuntimeException("Customer not found with id " + req.getEntityId()));

            CustomerAddressMapping mapping = customerAddressMappingRepository
                    .findByCustomerIdAndAddressId(customer.getId(), address.getId())
                    .orElse(new CustomerAddressMapping());

            mapping.setCustomer(customer);
            mapping.setAddress(address);
            mapping.setAddressType(req.getAddressType() != null ? req.getAddressType() : "SHIPPING");
            mapping.setReceiverName(req.getReceiverName());
            mapping.setReceiverPhone(req.getReceiverPhone());
            mapping.setIsDefault(req.getIsDefault() != null ? req.getIsDefault() : false);
            customerAddressMappingRepository.save(mapping);

        } else if ("AGENCY".equals(entityType)) {
            Agency agency = agencyRepository.findById(req.getEntityId())
                    .orElseThrow(() -> new RuntimeException("Agency not found with id " + req.getEntityId()));

            AgencyAddressMapping mapping = agencyAddressMappingRepository
                    .findByAgencyIdAndAddressId(agency.getId(), address.getId())
                    .orElse(new AgencyAddressMapping());

            mapping.setAgency(agency);
            mapping.setAddress(address);
            mapping.setAddressType(req.getAddressType() != null ? req.getAddressType() : "SHIPPING");
            mapping.setReceiverName(req.getReceiverName());
            mapping.setReceiverPhone(req.getReceiverPhone());
            mapping.setIsDefault(req.getIsDefault() != null ? req.getIsDefault() : false);
            agencyAddressMappingRepository.save(mapping);

        } else if ("TRANSPORTER".equals(entityType)) {
            Transporter transporter = transporterRepository.findById(req.getEntityId())
                    .orElseThrow(() -> new RuntimeException("Transporter not found with id " + req.getEntityId()));

            // chành xe lưu trực tiếp address_id + province/ward metadata, không cần bảng mapping riêng
            transporter.setAddressId(address.getId());
            if (address.getProvinceCode() != null) transporter.setProvinceCode(address.getProvinceCode());
            if (address.getProvinceName() != null) transporter.setProvinceName(address.getProvinceName());
            if (address.getWardCode() != null) transporter.setWardCode(address.getWardCode());
            if (address.getWardName() != null) transporter.setWardName(address.getWardName());
            transporterRepository.save(transporter);

        } else {
            throw new IllegalArgumentException("Unsupported entityType: " + req.getEntityType());
        }

        return mapToDTO(address);
    }

    public List<AddressDTO> getCustomerAddresses(Long customerId) {
        List<CustomerAddressMapping> mappings = customerAddressMappingRepository.findByCustomerIdOrderByIsDefaultDescCreatedAtDesc(customerId);
        List<AddressDTO> dtos = new ArrayList<>();
        for (CustomerAddressMapping m : mappings) {
            AddressDTO dto = mapToDTO(m.getAddress());
            dtos.add(dto);
        }
        return dtos;
    }

    public List<AddressDTO> getAgencyAddresses(Long agencyId) {
        List<AgencyAddressMapping> mappings = agencyAddressMappingRepository.findByAgencyIdOrderByIsDefaultDescCreatedAtDesc(agencyId);
        List<AddressDTO> dtos = new ArrayList<>();
        for (AgencyAddressMapping m : mappings) {
            AddressDTO dto = mapToDTO(m.getAddress());
            dtos.add(dto);
        }
        return dtos;
    }

    private AddressDTO mapToDTO(Address a) {
        AddressDTO dto = new AddressDTO();
        dto.setId(a.getId());
        dto.setFullAddress(a.getFullAddress());
        dto.setStreetAddress(a.getStreetAddress());
        dto.setWardName(a.getWardName());
        dto.setWardCode(a.getWardCode());
        dto.setDistrictName(a.getDistrictName());
        dto.setDistrictCode(a.getDistrictCode());
        dto.setProvinceName(a.getProvinceName());
        dto.setProvinceCode(a.getProvinceCode());
        dto.setLegacyFullAddress(a.getLegacyFullAddress());
        dto.setLegacyWardName(a.getLegacyWardName());
        dto.setLegacyWardCode(a.getLegacyWardCode());
        dto.setLegacyDistrictName(a.getLegacyDistrictName());
        dto.setLegacyDistrictCode(a.getLegacyDistrictCode());
        dto.setLegacyProvinceName(a.getLegacyProvinceName());
        dto.setLegacyProvinceCode(a.getLegacyProvinceCode());
        dto.setLatitude(a.getLatitude());
        dto.setLongitude(a.getLongitude());
        return dto;
    }
}
