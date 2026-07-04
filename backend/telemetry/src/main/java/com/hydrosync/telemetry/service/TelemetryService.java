package com.hydrosync.telemetry.service;

import com.hydrosync.telemetry.model.TelemetryData;
import com.hydrosync.telemetry.repository.TelemetryRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class TelemetryService {

    private final TelemetryRepository telemetryRepository;

    public TelemetryService(TelemetryRepository telemetryRepository) {
        this.telemetryRepository = telemetryRepository;
    }

    public Optional<TelemetryData> getLatestTelemetry(String deviceId) {
        return telemetryRepository.findLatestByDeviceId(deviceId);
    }

    public List<TelemetryData> getTelemetryByDate(String deviceId, String date) {
        return telemetryRepository.findByDeviceIdAndDate(deviceId, date);
    }

    public List<TelemetryData> getTelemetryByDateRange(String deviceId, String startDate, String endDate) {
        return telemetryRepository.findByDeviceIdAndDateRange(deviceId, startDate, endDate);
    }

    public List<TelemetryData> getAllTelemetry(String deviceId) {
        return telemetryRepository.findByDeviceId(deviceId);
    }

    private final java.util.Map<String, Boolean> motorStates = new java.util.concurrent.ConcurrentHashMap<>();
    private final java.util.Map<String, String> motorMessages = new java.util.concurrent.ConcurrentHashMap<>();

    public Boolean getMotorStatus(String deviceId) {
        return motorStates.getOrDefault(deviceId, false);
    }

    public String getMotorMessage(String deviceId) {
        return motorMessages.getOrDefault(deviceId, "Motor is idle.");
    }

    public void setMotorStatus(String deviceId, Boolean status, String message) {
        motorStates.put(deviceId, status);
        motorMessages.put(deviceId, message);
    }
}
