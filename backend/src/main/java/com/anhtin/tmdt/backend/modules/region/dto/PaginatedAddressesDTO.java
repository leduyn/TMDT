package com.anhtin.tmdt.backend.modules.region.dto;

import java.util.List;

public class PaginatedAddressesDTO {
    private List<OsmAddressDTO> elements;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;

    public PaginatedAddressesDTO() {}

    public PaginatedAddressesDTO(List<OsmAddressDTO> elements, int page, int size, long totalElements) {
        this.elements = elements;
        this.page = page;
        this.size = size;
        this.totalElements = totalElements;
        this.totalPages = (int) Math.ceil((double) totalElements / size);
    }

    public List<OsmAddressDTO> getElements() { return elements; }
    public void setElements(List<OsmAddressDTO> elements) { this.elements = elements; }

    public int getPage() { return page; }
    public void setPage(int page) { this.page = page; }

    public int getSize() { return size; }
    public void setSize(int size) { this.size = size; }

    public long getTotalElements() { return totalElements; }
    public void setTotalElements(long totalElements) { this.totalElements = totalElements; }

    public int getTotalPages() { return totalPages; }
    public void setTotalPages(int totalPages) { this.totalPages = totalPages; }
}
