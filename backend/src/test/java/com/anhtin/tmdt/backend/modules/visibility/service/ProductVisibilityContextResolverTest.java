package com.anhtin.tmdt.backend.modules.visibility.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyAddressMappingRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRankingRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.region.entity.BusinessRegion;
import com.anhtin.tmdt.backend.modules.region.entity.LegacyProvince;
import com.anhtin.tmdt.backend.modules.region.entity.Province;
import com.anhtin.tmdt.backend.modules.region.repository.BusinessRegionRepository;
import com.anhtin.tmdt.backend.modules.region.repository.LegacyProvinceRepository;
import com.anhtin.tmdt.backend.modules.region.repository.ProvinceMappingRepository;
import com.anhtin.tmdt.backend.modules.region.repository.ProvinceRepository;
import com.anhtin.tmdt.backend.modules.region.repository.WardRepository;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductVisibilityContextResolverTest {

    @Mock private AgencyRepository agencyRepository;
    @Mock private AgencyRankingRepository agencyRankingRepository;
    @Mock private AgencyAddressMappingRepository agencyAddressMappingRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private UserRepository userRepository;
    @Mock private WardRepository wardRepository;
    @Mock private LegacyProvinceRepository legacyProvinceRepository;
    @Mock private ProvinceRepository provinceRepository;
    @Mock private ProvinceMappingRepository provinceMappingRepository;
    @Mock private BusinessRegionRepository businessRegionRepository;

    @InjectMocks
    private ProductVisibilityContextResolver resolver;

    @Test
    void resolve_agencyWithFreeTextHcmShippingAddress_populatesProvincesAndMienNamRegion() {
        Agency agency = new Agency();
        agency.setId(1L);
        agency.setType(AgencyType.WHOLESALE);
        agency.setShippingAddress("24 Bến Cát, Phường Tân Sơn Nhất, Tp. HCM");

        Province hcmCurrent = new Province();
        hcmCurrent.setId(31L);
        hcmCurrent.setCode(79L);
        hcmCurrent.setName("Thành phố Hồ Chí Minh");

        LegacyProvince hcmLegacy = new LegacyProvince();
        hcmLegacy.setId(50L);
        hcmLegacy.setCode(79L);
        hcmLegacy.setName("Thành phố Hồ Chí Minh");

        BusinessRegion mienNam = new BusinessRegion();
        mienNam.setId(3L);
        mienNam.setCode("MIEN_NAM");
        mienNam.setName("Miền Nam");

        when(agencyRepository.findById(1L)).thenReturn(Optional.of(agency));
        when(agencyRankingRepository.findFirstByAgencyIdOrderByYearDescMonthDesc(1L)).thenReturn(Optional.empty());
        when(agencyAddressMappingRepository.findByAgencyIdOrderByIsDefaultDescCreatedAtDesc(1L))
                .thenReturn(Collections.emptyList());
        when(provinceRepository.findAll()).thenReturn(List.of(hcmCurrent));
        when(provinceRepository.findByCode(79L)).thenReturn(Optional.of(hcmCurrent));
        when(legacyProvinceRepository.findAll()).thenReturn(List.of(hcmLegacy));
        when(businessRegionRepository.findByCode("MIEN_NAM")).thenReturn(Optional.of(mienNam));

        ProductVisibilityContext ctx = resolver.resolve(null, 1L, null, "WEB");

        assertEquals("WHOLESALE", ctx.getCustomerChannel());
        assertEquals("79", ctx.getCurrentProvinceCode());
        assertEquals("79", ctx.getLegacyProvinceCode());
        assertEquals(3L, ctx.getBusinessRegionId());
        assertEquals("MIEN_NAM", ctx.getBusinessRegionCode());
    }
}

