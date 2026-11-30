package com.anhtin.tmdt.backend.modules.transporter.service;

import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.transporter.dto.*;
import com.anhtin.tmdt.backend.modules.transporter.entity.*;
import com.anhtin.tmdt.backend.modules.transporter.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class TransporterService {

    @Autowired
    private TransporterRepository transporterRepository;

    @Autowired
    private TransporterContactRepository contactRepository;

    @Autowired
    private TransporterRouteRepository routeRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private DriverRepository driverRepository;

    @Autowired
    private CustomerTransporterUsageRepository usageRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private TransporterRecommendationService recommendationService;

    @Autowired
    private RouteRepository scheduleRouteRepository;

    @Autowired
    private ScheduleRepository scheduleRepository;

    @Autowired
    private TripRepository tripRepository;

    public List<TransporterDTO> getAllTransporters(String search) {
        List<Transporter> transporters;
        if (search != null && !search.isBlank()) {
            String q = search.trim();
            transporters = transporterRepository.findByNameContainingIgnoreCaseOrCodeContainingIgnoreCaseOrPhoneContainingIgnoreCase(q, q, q);
        } else {
            transporters = transporterRepository.findAll();
        }
        return transporters.stream().map(TransporterDTO::new).collect(Collectors.toList());
    }

    public TransporterDTO getTransporterDetail(Long id) {
        Transporter transporter = findTransporter(id);
        TransporterDTO dto = new TransporterDTO(transporter);
        dto.setContacts(contactRepository.findByTransporterId(id).stream()
                .map(TransporterContactDTO::new).collect(Collectors.toList()));
        dto.setRoutes(routeRepository.findByTransporterId(id).stream()
                .map(TransporterRouteDTO::new).collect(Collectors.toList()));
        dto.setVehicles(vehicleRepository.findByTransporterId(id).stream()
                .map(v -> withRouteName(new VehicleDTO(v))).collect(Collectors.toList()));
        dto.setDrivers(driverRepository.findByTransporterId(id).stream()
                .map(d -> withRouteName(new DriverDTO(d))).collect(Collectors.toList()));
        return dto;
    }

    @Transactional
    public TransporterDTO createTransporter(TransporterRequest request) {
        String code = request.getCode();
        if (code == null || code.isBlank()) {
            code = "CX" + System.currentTimeMillis();
            request.setCode(code);
        }
        if (transporterRepository.existsByCode(code.trim())) {
            throw new RuntimeException("Mã chành xe đã tồn tại: " + code);
        }
        Transporter transporter = new Transporter();
        applyTransporterFields(transporter, request);
        transporter.setCode(code.trim());
        TransporterDTO saved = new TransporterDTO(transporterRepository.save(transporter));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public TransporterDTO updateTransporter(Long id, TransporterRequest request) {
        Transporter transporter = findTransporter(id);
        if (request.getCode() != null && !request.getCode().isBlank()
                && !request.getCode().trim().equals(transporter.getCode())
                && transporterRepository.existsByCode(request.getCode().trim())) {
            throw new RuntimeException("Mã chành xe đã tồn tại: " + request.getCode());
        }
        applyTransporterFields(transporter, request);
        TransporterDTO saved = new TransporterDTO(transporterRepository.save(transporter));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public void deleteTransporter(Long id) {
        findTransporter(id);
        contactRepository.findByTransporterId(id).forEach(contactRepository::delete);
        routeRepository.findByTransporterId(id).forEach(routeRepository::delete);
        vehicleRepository.findByTransporterId(id).forEach(vehicleRepository::delete);
        driverRepository.findByTransporterId(id).forEach(driverRepository::delete);
        transporterRepository.deleteById(id);
        recommendationService.evictAll();
    }

    @Transactional
    public TransporterQuickCreateResult quickCreateTransporter(TransporterQuickCreateRequest req) {
        if (req.getName() == null || req.getName().isBlank()) {
            throw new RuntimeException("Tên chành xe không được để trống");
        }
        if (req.getOriginProvinceCode() == null || req.getDestProvinceCode() == null) {
            throw new RuntimeException("Vui lòng chọn đủ tỉnh gửi và tỉnh đến");
        }

        Transporter transporter = new Transporter();
        String code = "CX" + System.currentTimeMillis();
        while (transporterRepository.existsByCode(code)) {
            code = "CX" + System.currentTimeMillis();
        }
        transporter.setCode(code);
        transporter.setName(req.getName().trim());
        transporter.setStatus(TransporterStatus.ACTIVE);
        transporter.setPhone(req.getPhone());
        transporter.setEmail(req.getEmail());
        transporter.setContactPerson(req.getContactPerson());
        transporter.setProvinceCode(req.getProvinceCode());
        transporter.setProvinceName(req.getProvinceName());
        transporter.setWardCode(req.getWardCode());
        transporter.setWardName(req.getWardName());
        Transporter savedTransporter = transporterRepository.save(transporter);

        TransporterRoute route = new TransporterRoute();
        route.setTransporter(savedTransporter);
        route.setActive(true);
        route.setRouteName(req.getRouteName());
        route.setOriginProvinceCode(req.getOriginProvinceCode());
        route.setOriginProvinceName(req.getOriginProvinceName());
        route.setOriginWardCode(req.getOriginWardCode());
        route.setOriginWardName(req.getOriginWardName());
        route.setDestProvinceCode(req.getDestProvinceCode());
        route.setDestProvinceName(req.getDestProvinceName());
        route.setDestWardCode(req.getDestWardCode());
        route.setDestWardName(req.getDestWardName());
        route.setDeliveryDays(req.getDeliveryDays());
        TransporterRoute savedRoute = routeRepository.save(route);

        // Also sync to Route entity (table routes) so it is immediately searchable in searchRoutes
        try {
            com.anhtin.tmdt.backend.modules.transporter.entity.Route scheduleRoute = new com.anhtin.tmdt.backend.modules.transporter.entity.Route();
            scheduleRoute.setTransporter(savedTransporter);
            scheduleRoute.setActive(true);
            scheduleRoute.setRouteName(req.getRouteName() != null && !req.getRouteName().isBlank() ? req.getRouteName() :
                    (req.getOriginProvinceName() != null ? req.getOriginProvinceName() : "") + " → " + (req.getDestProvinceName() != null ? req.getDestProvinceName() : ""));
            scheduleRoute.setOriginProvinceCode(req.getOriginProvinceCode());
            scheduleRoute.setOriginProvinceName(req.getOriginProvinceName());
            scheduleRoute.setOriginWardCode(req.getOriginWardCode());
            scheduleRoute.setOriginWardName(req.getOriginWardName());
            scheduleRoute.setDestProvinceCode(req.getDestProvinceCode());
            scheduleRoute.setDestProvinceName(req.getDestProvinceName());
            scheduleRoute.setDestWardCode(req.getDestWardCode());
            scheduleRoute.setDestWardName(req.getDestWardName());
            scheduleRoute.setDeliveryDays(req.getDeliveryDays());
            scheduleRouteRepository.save(scheduleRoute);
        } catch (Exception ex) {
            // Log but don't fail quick-create
            System.err.println("Warning: Failed to sync Route table on quick-create: " + ex.getMessage());
        }

        if (req.getContactName() != null && !req.getContactName().isBlank()) {
            TransporterContact contact = new TransporterContact();
            contact.setTransporter(savedTransporter);
            contact.setName(req.getContactName().trim());
            contact.setPhone(req.getContactPhone());
            contact.setPosition(req.getContactPosition());
            contact.setIsPrimary(true);
            contactRepository.save(contact);
        }

        if (req.getDriverName() != null && !req.getDriverName().isBlank()) {
            Driver driver = new Driver();
            driver.setTransporter(savedTransporter);
            driver.setName(req.getDriverName().trim());
            driver.setPhone(req.getDriverPhone());
            driver.setLicenseNumber(req.getDriverLicense());
            driver.setRouteId(savedRoute.getId());
            driver.setIsActive(true);
            driverRepository.save(driver);
        }

        if (req.getPlateNumber() != null && !req.getPlateNumber().isBlank()) {
            Vehicle vehicle = new Vehicle();
            vehicle.setTransporter(savedTransporter);
            vehicle.setPlateNumber(req.getPlateNumber().trim());
            vehicle.setVehicleType(req.getVehicleType());
            vehicle.setCapacity(req.getCapacity());
            vehicle.setRouteId(savedRoute.getId());
            vehicle.setIsActive(true);
            vehicleRepository.save(vehicle);
        }

        recommendationService.evictAll();

        TransporterDTO detail = getTransporterDetail(savedTransporter.getId());
        return new TransporterQuickCreateResult(detail, new TransporterRouteDTO(savedRoute));
    }

    public List<TransporterUsageDTO> getTransporterHistory(Long transporterId) {
        findTransporter(transporterId);
        return usageRepository.findByTransporterIdOrderByLastUsedAtDesc(transporterId).stream()
                .map(u -> {
                    TransporterUsageDTO dto = new TransporterUsageDTO();
                    dto.setId(u.getId());
                    dto.setCustomerId(u.getCustomerId());
                    dto.setCreatedById(u.getCreatedById());
                    dto.setUsageCount(u.getUsageCount());
                    dto.setCompletedCount(u.getCompletedCount());
                    dto.setLastUsedAt(u.getLastUsedAt());
                    Optional<Customer> customer = u.getCustomerId() != null
                            ? customerRepository.findById(u.getCustomerId()) : Optional.empty();
                    if (customer.isPresent()) {
                        Customer c = customer.get();
                        dto.setCustomerName(c.getOrganizationName() != null ? c.getOrganizationName() : c.getReceiverName());
                    }
                    return dto;
                }).collect(Collectors.toList());
    }

    // ---------- Contacts ----------

    public List<TransporterContactDTO> getContacts(Long transporterId) {
        findTransporter(transporterId);
        return contactRepository.findByTransporterId(transporterId).stream()
                .map(TransporterContactDTO::new).collect(Collectors.toList());
    }

    @Transactional
    public TransporterContactDTO createContact(Long transporterId, TransporterContactRequest request) {
        Transporter transporter = findTransporter(transporterId);
        TransporterContact contact = new TransporterContact();
        contact.setTransporter(transporter);
        applyContactFields(contact, request);
        TransporterContactDTO saved = new TransporterContactDTO(contactRepository.save(contact));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public TransporterContactDTO updateContact(Long contactId, TransporterContactRequest request) {
        TransporterContact contact = findContact(contactId);
        applyContactFields(contact, request);
        TransporterContactDTO saved = new TransporterContactDTO(contactRepository.save(contact));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public void deleteContact(Long contactId) {
        findContact(contactId);
        contactRepository.deleteById(contactId);
        recommendationService.evictAll();
    }

    // ---------- Routes ----------

    public List<TransporterRouteDTO> getRoutes(Long transporterId) {
        findTransporter(transporterId);
        return routeRepository.findByTransporterId(transporterId).stream()
                .map(TransporterRouteDTO::new).collect(Collectors.toList());
    }

    @Transactional
    public TransporterRouteDTO createRoute(Long transporterId, TransporterRouteRequest request) {
        Transporter transporter = findTransporter(transporterId);
        TransporterRoute route = new TransporterRoute();
        route.setTransporter(transporter);
        applyRouteFields(route, request);
        TransporterRouteDTO saved = new TransporterRouteDTO(routeRepository.save(route));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public TransporterRouteDTO updateRoute(Long routeId, TransporterRouteRequest request) {
        TransporterRoute route = findRoute(routeId);
        applyRouteFields(route, request);
        TransporterRouteDTO saved = new TransporterRouteDTO(routeRepository.save(route));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public void deleteRoute(Long routeId) {
        findRoute(routeId);
        routeRepository.deleteById(routeId);
        recommendationService.evictAll();
    }

    // ---------- Vehicles ----------

    public List<VehicleDTO> getVehicles(Long transporterId) {
        findTransporter(transporterId);
        return vehicleRepository.findByTransporterId(transporterId).stream()
                .map(v -> withRouteName(new VehicleDTO(v))).collect(Collectors.toList());
    }

    @Transactional
    public VehicleDTO createVehicle(Long transporterId, VehicleRequest request) {
        Transporter transporter = findTransporter(transporterId);
        Vehicle vehicle = new Vehicle();
        vehicle.setTransporter(transporter);
        applyVehicleFields(vehicle, request);
        VehicleDTO saved = new VehicleDTO(vehicleRepository.save(vehicle));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public VehicleDTO updateVehicle(Long vehicleId, VehicleRequest request) {
        Vehicle vehicle = findVehicle(vehicleId);
        applyVehicleFields(vehicle, request);
        VehicleDTO saved = new VehicleDTO(vehicleRepository.save(vehicle));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public void deleteVehicle(Long vehicleId) {
        findVehicle(vehicleId);
        vehicleRepository.deleteById(vehicleId);
        recommendationService.evictAll();
    }

    // ---------- Drivers ----------

    public List<DriverDTO> getDrivers(Long transporterId) {
        findTransporter(transporterId);
        return driverRepository.findByTransporterId(transporterId).stream()
                .map(d -> withRouteName(new DriverDTO(d))).collect(Collectors.toList());
    }

    @Transactional
    public DriverDTO createDriver(Long transporterId, DriverRequest request) {
        Transporter transporter = findTransporter(transporterId);
        Driver driver = new Driver();
        driver.setTransporter(transporter);
        applyDriverFields(driver, request);
        DriverDTO saved = new DriverDTO(driverRepository.save(driver));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public DriverDTO updateDriver(Long driverId, DriverRequest request) {
        Driver driver = findDriver(driverId);
        applyDriverFields(driver, request);
        DriverDTO saved = new DriverDTO(driverRepository.save(driver));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public void deleteDriver(Long driverId) {
        findDriver(driverId);
        driverRepository.deleteById(driverId);
        recommendationService.evictAll();
    }

    // ---------- Schedules ----------

    public List<ScheduleDTO> getSchedules(Long routeId) {
        findScheduleRoute(routeId);
        return scheduleRepository.findByRouteIdAndActiveTrue(routeId).stream()
                .map(this::toScheduleDTO).collect(Collectors.toList());
    }

    @Transactional
    public ScheduleDTO createSchedule(Long routeId, ScheduleRequest request) {
        Route route = findScheduleRoute(routeId);
        Schedule s = new Schedule();
        s.setRoute(route);
        applyScheduleFields(s, request);
        ScheduleDTO saved = toScheduleDTO(scheduleRepository.save(s));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public ScheduleDTO updateSchedule(Long scheduleId, ScheduleRequest request) {
        Schedule s = findSchedule(scheduleId);
        applyScheduleFields(s, request);
        ScheduleDTO saved = toScheduleDTO(scheduleRepository.save(s));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public void deleteSchedule(Long scheduleId) {
        Schedule s = findSchedule(scheduleId);
        scheduleRepository.delete(s);
        recommendationService.evictAll();
    }

    // ---------- Trips ----------

    public List<TripDTO> getTrips(Long scheduleId, String date) {
        findSchedule(scheduleId);
        List<Trip> trips = tripRepository.findByScheduleId(scheduleId);
        if (date != null && !date.isBlank()) {
            try {
                LocalDate d = LocalDate.parse(date);
                trips = trips.stream().filter(t -> d.equals(t.getDate())).collect(Collectors.toList());
            } catch (Exception ignored) {
            }
        }
        return trips.stream().map(this::toTripDTO).collect(Collectors.toList());
    }

    @Transactional
    public TripDTO createTrip(Long scheduleId, TripRequest request) {
        Schedule schedule = findSchedule(scheduleId);
        Trip t = new Trip();
        t.setSchedule(schedule);
        applyTripFields(t, request);
        TripDTO saved = toTripDTO(tripRepository.save(t));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public TripDTO updateTrip(Long tripId, TripRequest request) {
        Trip t = findTrip(tripId);
        applyTripFields(t, request);
        TripDTO saved = toTripDTO(tripRepository.save(t));
        recommendationService.evictAll();
        return saved;
    }

    @Transactional
    public void deleteTrip(Long tripId) {
        Trip t = findTrip(tripId);
        tripRepository.delete(t);
        recommendationService.evictAll();
    }

    public List<TripDTO> getAvailableTrips(Long transporterId, LocalDate date) {
        return tripRepository.findByTransporterAndDate(transporterId, date).stream()
                .map(this::toTripDTO).collect(Collectors.toList());
    }

    // ---------- Helpers ----------

    private Transporter findTransporter(Long id) {
        return transporterRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy chành xe id " + id));
    }

    private TransporterContact findContact(Long id) {
        return contactRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy người liên hệ id " + id));
    }

    private TransporterRoute findRoute(Long id) {
        return routeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tuyến id " + id));
    }

    private Vehicle findVehicle(Long id) {
        return vehicleRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy xe id " + id));
    }

    private Driver findDriver(Long id) {
        return driverRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài xế id " + id));
    }

    private Route findScheduleRoute(Long id) {
        return scheduleRouteRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tuyến (routes) id " + id));
    }

    private Schedule findSchedule(Long id) {
        return scheduleRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch chạy id " + id));
    }

    private Trip findTrip(Long id) {
        return tripRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy chuyến id " + id));
    }

    private void applyScheduleFields(Schedule s, ScheduleRequest r) {
        if (r.getDaysOfWeek() != null) s.setDaysOfWeek(r.getDaysOfWeek());
        if (r.getPickupTime() != null) s.setPickupTime(r.getPickupTime());
        if (r.getDropoffTime() != null) s.setDropoffTime(r.getDropoffTime());
        if (r.getEtaTime() != null) s.setEtaTime(r.getEtaTime());
        if (r.getActive() != null) s.setActive(r.getActive());
    }

    private void applyTripFields(Trip t, TripRequest r) {
        if (r.getDate() != null) t.setDate(r.getDate());
        if (r.getStatus() != null && !r.getStatus().isBlank()) {
            try {
                t.setStatus(Trip.TripStatus.valueOf(r.getStatus().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Trạng thái chuyến không hợp lệ: " + r.getStatus());
            }
        }
        if (r.getVehicleId() != null) t.setVehicleId(r.getVehicleId());
        if (r.getDriverName() != null) t.setDriverName(r.getDriverName());
        if (r.getDriverPhone() != null) t.setDriverPhone(r.getDriverPhone());
        if (r.getActualPickupTime() != null) t.setActualPickupTime(r.getActualPickupTime());
        if (r.getActualDropoffTime() != null) t.setActualDropoffTime(r.getActualDropoffTime());
        if (r.getActualEtaTime() != null) t.setActualEtaTime(r.getActualEtaTime());
    }

    private ScheduleDTO toScheduleDTO(Schedule s) {
        ScheduleDTO dto = new ScheduleDTO();
        dto.setId(s.getId());
        dto.setRouteId(s.getRoute() != null ? s.getRoute().getId() : null);
        dto.setRouteName(s.getRoute() != null ? s.getRoute().getRouteName() : null);
        dto.setDaysOfWeek(s.getDaysOfWeek());
        dto.setPickupTime(s.getPickupTime());
        dto.setDropoffTime(s.getDropoffTime());
        dto.setEtaTime(s.getEtaTime());
        dto.setActive(s.getActive());
        dto.setCreatedAt(s.getCreatedAt());
        return dto;
    }

    private TripDTO toTripDTO(Trip t) {
        TripDTO dto = new TripDTO();
        dto.setId(t.getId());
        dto.setScheduleId(t.getSchedule() != null ? t.getSchedule().getId() : null);
        dto.setDate(t.getDate());
        dto.setStatus(t.getStatus() != null ? t.getStatus().name() : null);
        dto.setActualPickupTime(t.getActualPickupTime());
        dto.setActualDropoffTime(t.getActualDropoffTime());
        dto.setActualEtaTime(t.getActualEtaTime());
        dto.setVehicleId(t.getVehicleId());
        dto.setDriverName(t.getDriverName());
        dto.setDriverPhone(t.getDriverPhone());
        dto.setOrderCount(t.getOrderCount());
        dto.setCreatedAt(t.getCreatedAt());
        return dto;
    }

    private void applyTransporterFields(Transporter t, TransporterRequest r) {
        if (r.getName() != null) t.setName(r.getName());
        if (r.getShortName() != null) t.setShortName(r.getShortName());
        if (r.getPhone() != null) t.setPhone(r.getPhone());
        if (r.getEmail() != null) t.setEmail(r.getEmail());
        if (r.getContactPerson() != null) t.setContactPerson(r.getContactPerson());
        if (r.getNote() != null) t.setNote(r.getNote());
        if (r.getAddressId() != null) t.setAddressId(r.getAddressId());
        if (r.getProvinceCode() != null) t.setProvinceCode(r.getProvinceCode());
        if (r.getWardCode() != null) t.setWardCode(r.getWardCode());
        if (r.getProvinceName() != null) t.setProvinceName(r.getProvinceName());
        if (r.getWardName() != null) t.setWardName(r.getWardName());
        if (r.getStatus() != null && !r.getStatus().isBlank()) {
            try {
                t.setStatus(TransporterStatus.valueOf(r.getStatus().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Trạng thái không hợp lệ: " + r.getStatus());
            }
        }
    }

    private void applyContactFields(TransporterContact c, TransporterContactRequest r) {
        if (r.getName() != null) c.setName(r.getName());
        if (r.getPhone() != null) c.setPhone(r.getPhone());
        if (r.getPosition() != null) c.setPosition(r.getPosition());
        if (r.getIsPrimary() != null) c.setIsPrimary(r.getIsPrimary());
    }

    private void applyRouteFields(TransporterRoute route, TransporterRouteRequest r) {
        if (r.getRouteName() != null) route.setRouteName(r.getRouteName());
        if (r.getOriginAddressId() != null) route.setOriginAddressId(r.getOriginAddressId());
        if (r.getOriginProvinceCode() != null) route.setOriginProvinceCode(r.getOriginProvinceCode());
        if (r.getOriginProvinceName() != null) route.setOriginProvinceName(r.getOriginProvinceName());
        if (r.getOriginWardCode() != null) route.setOriginWardCode(r.getOriginWardCode());
        if (r.getOriginWardName() != null) route.setOriginWardName(r.getOriginWardName());
        if (r.getDestAddressId() != null) route.setDestAddressId(r.getDestAddressId());
        if (r.getDestProvinceCode() != null) route.setDestProvinceCode(r.getDestProvinceCode());
        if (r.getDestProvinceName() != null) route.setDestProvinceName(r.getDestProvinceName());
        if (r.getDestWardCode() != null) route.setDestWardCode(r.getDestWardCode());
        if (r.getDestWardName() != null) route.setDestWardName(r.getDestWardName());
        if (r.getDeliveryDays() != null) route.setDeliveryDays(r.getDeliveryDays());
        if (r.getActive() != null) route.setActive(r.getActive());
    }

    private void applyVehicleFields(Vehicle v, VehicleRequest r) {
        if (r.getPlateNumber() != null) v.setPlateNumber(r.getPlateNumber());
        if (r.getVehicleType() != null) v.setVehicleType(r.getVehicleType());
        if (r.getCapacity() != null) v.setCapacity(r.getCapacity());
        if (r.getIsActive() != null) v.setIsActive(r.getIsActive());
        if (r.getRouteId() != null) {
            TransporterRoute route = routeRepository.findById(r.getRouteId()).orElse(null);
            if (route == null || route.getTransporter() == null
                    || !route.getTransporter().getId().equals(v.getTransporter().getId())) {
                throw new RuntimeException("Tuyến " + r.getRouteId() + " không thuộc chành xe này");
            }
        }
        v.setRouteId(r.getRouteId());
        if (r.getDriverId() != null) v.setDriverId(r.getDriverId());
        if (r.getNotes() != null) v.setNotes(r.getNotes());
    }

    private void applyDriverFields(Driver d, DriverRequest r) {
        if (r.getName() != null) d.setName(r.getName());
        if (r.getPhone() != null) d.setPhone(r.getPhone());
        if (r.getLicenseNumber() != null) d.setLicenseNumber(r.getLicenseNumber());
        if (r.getIsActive() != null) d.setIsActive(r.getIsActive());
        if (r.getRouteId() != null) {
            TransporterRoute route = routeRepository.findById(r.getRouteId()).orElse(null);
            if (route == null || route.getTransporter() == null
                    || !route.getTransporter().getId().equals(d.getTransporter().getId())) {
                throw new RuntimeException("Tuyến " + r.getRouteId() + " không thuộc chành xe này");
            }
        }
        d.setRouteId(r.getRouteId());
    }

    private VehicleDTO withRouteName(VehicleDTO dto) {
        if (dto.getRouteId() != null) {
            routeRepository.findById(dto.getRouteId())
                    .ifPresent(r -> dto.setRouteName(r.getRouteName() != null && !r.getRouteName().isBlank()
                            ? r.getRouteName()
                            : (r.getOriginProvinceName() != null ? r.getOriginProvinceName() : "") + " → " + (r.getDestProvinceName() != null ? r.getDestProvinceName() : "")));
        }
        return dto;
    }

    private DriverDTO withRouteName(DriverDTO dto) {
        if (dto.getRouteId() != null) {
            routeRepository.findById(dto.getRouteId())
                    .ifPresent(r -> dto.setRouteName(r.getRouteName() != null && !r.getRouteName().isBlank()
                            ? r.getRouteName()
                            : (r.getOriginProvinceName() != null ? r.getOriginProvinceName() : "") + " → " + (r.getDestProvinceName() != null ? r.getDestProvinceName() : "")));
        }
        return dto;
    }
}