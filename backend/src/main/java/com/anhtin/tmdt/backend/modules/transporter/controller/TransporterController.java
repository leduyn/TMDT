package com.anhtin.tmdt.backend.modules.transporter.controller;

import com.anhtin.tmdt.backend.modules.transporter.dto.*;
import com.anhtin.tmdt.backend.modules.transporter.service.TransporterRecommendationService;
import com.anhtin.tmdt.backend.modules.transporter.service.TransporterSelectionService;
import com.anhtin.tmdt.backend.modules.transporter.service.TransporterService;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/transporters")
@CrossOrigin(origins = "*")
public class TransporterController {

    @Autowired
    private TransporterService transporterService;

    @Autowired
    private TransporterRecommendationService transporterRecommendationService;

    @Autowired
    private TransporterSelectionService transporterSelectionService;

    private Long resolveUserId(Authentication authentication) {
        if (authentication == null) return null;
        Object principal = authentication.getPrincipal();
        if (principal instanceof UserDetailsImpl) {
            return ((UserDetailsImpl) principal).getId();
        } else if (principal instanceof AgencyUserDetails) {
            return ((AgencyUserDetails) principal).getId();
        }
        return null;
    }

    @GetMapping("/search")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<TransporterSearchResultDTO> searchTransporters(
            @RequestParam(required = false) Long originProvinceCode,
            @RequestParam(required = false) Long originWardCode,
            @RequestParam(required = false) Long destProvinceCode,
            @RequestParam(required = false) Long destWardCode) {
        return transporterRecommendationService.search(originProvinceCode, originWardCode, destProvinceCode, destWardCode);
    }

    @GetMapping("/pickup-config")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public PickupConfigDTO getPickupConfig() {
        return transporterRecommendationService.getDefaultPickup();
    }

    @PutMapping("/pickup-config")
    @PreAuthorize("hasRole('COMPANY')")
    public PickupConfigDTO updatePickupConfig(@RequestBody PickupConfigDTO dto, Authentication authentication) {
        return transporterRecommendationService.updateDefaultPickup(dto, resolveUserId(authentication));
    }

    @GetMapping
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<TransporterDTO> getAllTransporters(@RequestParam(required = false) String search) {
        return transporterService.getAllTransporters(search);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public TransporterDTO getTransporterDetail(@PathVariable Long id) {
        return transporterService.getTransporterDetail(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('COMPANY')")
    public TransporterDTO createTransporter(@RequestBody TransporterRequest request) {
        return transporterService.createTransporter(request);
    }

    @PostMapping("/quick-create")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public TransporterQuickCreateResult quickCreateTransporter(@RequestBody TransporterQuickCreateRequest request) {
        return transporterService.quickCreateTransporter(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public TransporterDTO updateTransporter(@PathVariable Long id, @RequestBody TransporterRequest request) {
        return transporterService.updateTransporter(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('COMPANY')")
    public void deleteTransporter(@PathVariable Long id) {
        transporterService.deleteTransporter(id);
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<TransporterUsageDTO> getTransporterHistory(@PathVariable Long id) {
        return transporterService.getTransporterHistory(id);
    }

    @GetMapping("/customer/{customerId}/usage")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<OrderTransporterDTO> getCustomerTransporterUsage(@PathVariable Long customerId) {
        return transporterSelectionService.getOrderTransportersByCustomer(customerId);
    }

    @GetMapping("/agency/{agencyId}/usage")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public AgencyTransporterUsageDTO getAgencyTransporterUsage(@PathVariable Long agencyId) {
        return transporterSelectionService.getAgencyTransporterUsage(agencyId);
    }

    // ---------- Contacts ----------

    @GetMapping("/{id}/contacts")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<TransporterContactDTO> getContacts(@PathVariable Long id) {
        return transporterService.getContacts(id);
    }

    @PostMapping("/{id}/contacts")
    @PreAuthorize("hasRole('COMPANY')")
    public TransporterContactDTO createContact(@PathVariable Long id, @RequestBody TransporterContactRequest request) {
        return transporterService.createContact(id, request);
    }

    @PutMapping("/{id}/contacts/{contactId}")
    @PreAuthorize("hasRole('COMPANY')")
    public TransporterContactDTO updateContact(@PathVariable Long contactId, @RequestBody TransporterContactRequest request) {
        return transporterService.updateContact(contactId, request);
    }

    @DeleteMapping("/{id}/contacts/{contactId}")
    @PreAuthorize("hasRole('COMPANY')")
    public void deleteContact(@PathVariable Long contactId) {
        transporterService.deleteContact(contactId);
    }

    // ---------- Routes ----------

    @GetMapping("/{id}/routes")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<TransporterRouteDTO> getRoutes(@PathVariable Long id) {
        return transporterService.getRoutes(id);
    }

    @PostMapping("/{id}/routes")
    @PreAuthorize("hasRole('COMPANY')")
    public TransporterRouteDTO createRoute(@PathVariable Long id, @RequestBody TransporterRouteRequest request) {
        return transporterService.createRoute(id, request);
    }

    @PutMapping("/{id}/routes/{routeId}")
    @PreAuthorize("hasRole('COMPANY')")
    public TransporterRouteDTO updateRoute(@PathVariable Long routeId, @RequestBody TransporterRouteRequest request) {
        return transporterService.updateRoute(routeId, request);
    }

    @DeleteMapping("/{id}/routes/{routeId}")
    @PreAuthorize("hasRole('COMPANY')")
    public void deleteRoute(@PathVariable Long routeId) {
        transporterService.deleteRoute(routeId);
    }

    // ---------- Vehicles ----------

    @GetMapping("/{id}/vehicles")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<VehicleDTO> getVehicles(@PathVariable Long id) {
        return transporterService.getVehicles(id);
    }

    @PostMapping("/{id}/vehicles")
    @PreAuthorize("hasRole('COMPANY')")
    public VehicleDTO createVehicle(@PathVariable Long id, @RequestBody VehicleRequest request) {
        return transporterService.createVehicle(id, request);
    }

    @PutMapping("/{id}/vehicles/{vehicleId}")
    @PreAuthorize("hasRole('COMPANY')")
    public VehicleDTO updateVehicle(@PathVariable Long vehicleId, @RequestBody VehicleRequest request) {
        return transporterService.updateVehicle(vehicleId, request);
    }

    @DeleteMapping("/{id}/vehicles/{vehicleId}")
    @PreAuthorize("hasRole('COMPANY')")
    public void deleteVehicle(@PathVariable Long vehicleId) {
        transporterService.deleteVehicle(vehicleId);
    }

    // ---------- Drivers ----------

    @GetMapping("/{id}/drivers")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<DriverDTO> getDrivers(@PathVariable Long id) {
        return transporterService.getDrivers(id);
    }

    @PostMapping("/{id}/drivers")
    @PreAuthorize("hasRole('COMPANY')")
    public DriverDTO createDriver(@PathVariable Long id, @RequestBody DriverRequest request) {
        return transporterService.createDriver(id, request);
    }

    @PutMapping("/{id}/drivers/{driverId}")
    @PreAuthorize("hasRole('COMPANY')")
    public DriverDTO updateDriver(@PathVariable Long driverId, @RequestBody DriverRequest request) {
        return transporterService.updateDriver(driverId, request);
    }

    @DeleteMapping("/{id}/drivers/{driverId}")
    @PreAuthorize("hasRole('COMPANY')")
    public void deleteDriver(@PathVariable Long driverId) {
        transporterService.deleteDriver(driverId);
    }

    // ---------- Schedules (per Route) ----------

    @GetMapping("/routes/{routeId}/schedules")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<ScheduleDTO> getSchedules(@PathVariable Long routeId) {
        return transporterService.getSchedules(routeId);
    }

    @PostMapping("/routes/{routeId}/schedules")
    @PreAuthorize("hasRole('COMPANY')")
    public ScheduleDTO createSchedule(@PathVariable Long routeId, @RequestBody ScheduleRequest request) {
        return transporterService.createSchedule(routeId, request);
    }

    @PutMapping("/routes/{routeId}/schedules/{scheduleId}")
    @PreAuthorize("hasRole('COMPANY')")
    public ScheduleDTO updateSchedule(@PathVariable Long scheduleId, @RequestBody ScheduleRequest request) {
        return transporterService.updateSchedule(scheduleId, request);
    }

    @DeleteMapping("/routes/{routeId}/schedules/{scheduleId}")
    @PreAuthorize("hasRole('COMPANY')")
    public void deleteSchedule(@PathVariable Long scheduleId) {
        transporterService.deleteSchedule(scheduleId);
    }

    // ---------- Trips (per Schedule) ----------

    @GetMapping("/schedules/{scheduleId}/trips")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<TripDTO> getTrips(@PathVariable Long scheduleId, @RequestParam(required = false) String date) {
        return transporterService.getTrips(scheduleId, date);
    }

    @PostMapping("/schedules/{scheduleId}/trips")
    @PreAuthorize("hasRole('COMPANY')")
    public TripDTO createTrip(@PathVariable Long scheduleId, @RequestBody TripRequest request) {
        return transporterService.createTrip(scheduleId, request);
    }

    @PutMapping("/schedules/{scheduleId}/trips/{tripId}")
    @PreAuthorize("hasRole('COMPANY')")
    public TripDTO updateTrip(@PathVariable Long tripId, @RequestBody TripRequest request) {
        return transporterService.updateTrip(tripId, request);
    }

    @DeleteMapping("/schedules/{scheduleId}/trips/{tripId}")
    @PreAuthorize("hasRole('COMPANY')")
    public void deleteTrip(@PathVariable Long tripId) {
        transporterService.deleteTrip(tripId);
    }

    // ---------- Available trips for a transporter on a given date ----------

    @GetMapping("/{id}/available-trips")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public List<TripDTO> getAvailableTrips(@PathVariable Long id, @RequestParam String date) {
        return transporterService.getAvailableTrips(id, LocalDate.parse(date));
    }
}