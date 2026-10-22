package com.anhtin.tmdt.backend.modules.transporter.dto;

public class TransporterQuickCreateResult {
    private TransporterDTO transporter;
    private TransporterRouteDTO route;

    public TransporterQuickCreateResult() {}

    public TransporterQuickCreateResult(TransporterDTO transporter, TransporterRouteDTO route) {
        this.transporter = transporter;
        this.route = route;
    }

    public TransporterDTO getTransporter() { return transporter; }
    public void setTransporter(TransporterDTO transporter) { this.transporter = transporter; }
    public TransporterRouteDTO getRoute() { return route; }
    public void setRoute(TransporterRouteDTO route) { this.route = route; }
}
