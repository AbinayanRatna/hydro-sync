package com.hydrosync.telemetry.controller;

import java.util.List;
import java.util.Optional;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hydrosync.telemetry.model.TelemetryData;
import com.hydrosync.telemetry.service.TelemetryService;
import com.hydrosync.telemetry.websocket.TelemetryWebSocketHandler;
import com.fasterxml.jackson.databind.ObjectMapper;

@RestController
public class TelemetryController {

    private final TelemetryService telemetryService;
    private final TelemetryWebSocketHandler webSocketHandler;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public TelemetryController(TelemetryService telemetryService, TelemetryWebSocketHandler webSocketHandler) {
        this.telemetryService = telemetryService;
        this.webSocketHandler = webSocketHandler;
    }

    private final java.net.http.HttpClient httpClient = java.net.http.HttpClient.newHttpClient();

    private void notifyIngestionMotorChange(String deviceId, boolean status) {
        try {
            java.net.http.HttpRequest request = java.net.http.HttpRequest.newBuilder()
                    .uri(java.net.URI.create("http://localhost:8095/ingestion/publish-motor?deviceId=" + deviceId + "&status=" + status))
                    .POST(java.net.http.HttpRequest.BodyPublishers.noBody())
                    .build();
            httpClient.sendAsync(request, java.net.http.HttpResponse.BodyHandlers.discarding());
        } catch (Exception e) {
            // ignore
        }
    }

    @PostMapping("/internal/publish")
    public ResponseEntity<Void> publishTelemetry(@RequestBody TelemetryData data) {
        try {
            if (data.getDeviceId() != null && data.getWaterLevel() != null) {
                String devId = data.getDeviceId();
                double wl = data.getWaterLevel();
                boolean currentStatus = telemetryService.getMotorStatus(devId);
                if (wl < 25) {
                    if (!currentStatus) {
                        telemetryService.setMotorStatus(devId, true, "Water level dropped below 25. Motor activated automatically.");
                        notifyIngestionMotorChange(devId, true);
                    }
                } else {
                    if (currentStatus) {
                        telemetryService.setMotorStatus(devId, false, "Water level restored. Motor deactivated automatically.");
                        notifyIngestionMotorChange(devId, false);
                    }
                }
            }
            if (data.getDeviceId() != null) {
                data.setMotorStatus(telemetryService.getMotorStatus(data.getDeviceId()));
                data.setMotorMessage(telemetryService.getMotorMessage(data.getDeviceId()));
            }
            String json = objectMapper.writeValueAsString(data);
            webSocketHandler.broadcastTelemetry(data.getDeviceId(), json);
        } catch (Exception e) {
            // ignore
        }
        return ResponseEntity.ok().build();
    }

    @GetMapping("/latest/{deviceId}")
    public ResponseEntity<TelemetryData> getLatestTelemetry(@PathVariable String deviceId) {
        Optional<TelemetryData> data = telemetryService.getLatestTelemetry(deviceId);
        if (data.isPresent()) {
            data.get().setMotorStatus(telemetryService.getMotorStatus(deviceId));
            data.get().setMotorMessage(telemetryService.getMotorMessage(deviceId));
            return ResponseEntity.ok(data.get());
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/motor/status/{deviceId}")
    public ResponseEntity<?> getMotorStatus(@PathVariable String deviceId) {
        return ResponseEntity.ok(java.util.Map.of(
                "motorStatus", telemetryService.getMotorStatus(deviceId),
                "motorMessage", telemetryService.getMotorMessage(deviceId)
        ));
    }

    @PostMapping("/motor/control/{deviceId}")
    public ResponseEntity<?> controlMotor(
            @PathVariable String deviceId,
            @RequestParam boolean status) {
        String msg = status ? "Motor turned ON manually." : "Motor turned OFF manually.";
        telemetryService.setMotorStatus(deviceId, status, msg);
        notifyIngestionMotorChange(deviceId, status);
        
        // Push a real-time event to the frontend WebSocket so it gets updated instantly.
        // We set only motor parameters so we do not overwrite sensor values in the client state.
        TelemetryData fakeData = new TelemetryData();
        fakeData.setDeviceId(deviceId);
        fakeData.setMotorStatus(status);
        fakeData.setMotorMessage(msg);
        fakeData.setTimestamp(java.time.Instant.now().toString());
        
        try {
            String json = objectMapper.writeValueAsString(fakeData);
            webSocketHandler.broadcastTelemetry(deviceId, json);
        } catch (Exception e) {
            // ignore
        }
        
        return ResponseEntity.ok(java.util.Map.of(
                "deviceId", deviceId,
                "motorStatus", status,
                "motorMessage", msg
        ));
    }

    @GetMapping("/history/{deviceId}/{date}")
    public ResponseEntity<List<TelemetryData>> getTelemetryByDate(
            @PathVariable String deviceId,
            @PathVariable String date) {
        List<TelemetryData> data = telemetryService.getTelemetryByDate(deviceId, date);
        return ResponseEntity.ok(data);
    }

    @GetMapping("/range/{deviceId}")
    public ResponseEntity<List<TelemetryData>> getTelemetryByDateRange(
            @PathVariable String deviceId,
            @RequestParam String startDate,
            @RequestParam String endDate) {
        List<TelemetryData> data = telemetryService.getTelemetryByDateRange(deviceId, startDate, endDate);
        return ResponseEntity.ok(data);
    }

    @GetMapping("/all/{deviceId}")
    public ResponseEntity<List<TelemetryData>> getAllTelemetry(@PathVariable String deviceId) {
        List<TelemetryData> data = telemetryService.getAllTelemetry(deviceId);
        return ResponseEntity.ok(data);
    }

    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        return ResponseEntity.ok("Telemetry service is running");
    }

    @GetMapping("/status/{deviceId}")
    public ResponseEntity<Object> getDeviceStatus(@PathVariable String deviceId) {
        Optional<TelemetryData> latest = telemetryService.getLatestTelemetry(deviceId);
        if (latest.isEmpty()) {
            return ResponseEntity.ok(java.util.Map.of(
                    "deviceId", deviceId,
                    "status", "NO_DATA",
                    "message", "No telemetry data found for this device"));
        }
        TelemetryData data = latest.get();
        String status = "NORMAL";
        if (data.getTemperature() != null && data.getTemperature() > 35)
            status = "HIGH_TEMP";
        else if (data.getWaterLevel() != null && data.getWaterLevel() < 10)
            status = "LOW_WATER";
        else if (data.getPh() != null && (data.getPh() < 5.5 || data.getPh() > 7.5))
            status = "PH_OUT_OF_RANGE";

        return ResponseEntity.ok(java.util.Map.of(
                "deviceId", deviceId,
                "status", status,
                "lastSeen", data.getTimestamp(),
                "temperature", data.getTemperature() != null ? data.getTemperature() : "N/A",
                "moisture", data.getMoisture() != null ? data.getMoisture() : "N/A",
                "waterLevel", data.getWaterLevel() != null ? data.getWaterLevel() : "N/A",
                "ph", data.getPh() != null ? data.getPh() : "N/A"));
    }
}
