package com.anhtin.tmdt.backend.modules.transporter.dto;

import java.util.List;

public class TransporterSearchResultDTO {
    private TransporterDTO transporter;
    private List<RouteDTO> routes;
    private boolean matchesDestinationWard;

    public TransporterSearchResultDTO() {}

    public TransporterDTO getTransporter() { return transporter; }
    public void setTransporter(TransporterDTO transporter) { this.transporter = transporter; }
    public List<RouteDTO> getRoutes() { return routes; }
    public void setRoutes(List<RouteDTO> routes) { this.routes = routes; }
    public boolean isMatchesDestinationWard() { return matchesDestinationWard; }
    public boolean getMatchesDestinationWard() { return matchesDestinationWard; }
    public void setMatchesDestinationWard(boolean matchesDestinationWard) { this.matchesDestinationWard = matchesDestinationWard; }
}