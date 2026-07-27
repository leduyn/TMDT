package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.AddressAlias;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AddressAliasRepository extends JpaRepository<AddressAlias, Long> {
    List<AddressAlias> findByAlias(String alias);
}
