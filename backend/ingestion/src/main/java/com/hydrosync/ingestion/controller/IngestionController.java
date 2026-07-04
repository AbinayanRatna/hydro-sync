package com.hydrosync.ingestion.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hydrosync.ingestion.service.MqttIngestionService;

@RestController
@RequestMapping("/ingestion")
public class IngestionController {

    private final MqttIngestionService ingestionService;

    @Value("${mqtt.broker}")
    private String broker;

    @Value("${mqtt.topic-filter}")
    private String topicFilter;

    @Value("${mqtt.client-id}")
    private String clientId;

    public IngestionController(MqttIngestionService ingestionService) {
        this.ingestionService = ingestionService;
    }

    @GetMapping("/health")
    public ResponseEntity<String> getHealth() {
        return ResponseEntity.ok("Ingestion Service is healthy");
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        return ResponseEntity.ok(Map.of(
                "connected", ingestionService.isConnected(),
                "broker", broker,
                "clientId", clientId,
                "messageCount", ingestionService.getMessageCount()));
    }

    @PostMapping("/reconnect")
    public ResponseEntity<Map<String, Object>> reconnect() {
        ingestionService.connect();
        return ResponseEntity.ok(Map.of(
                "status", "RECONNECT_TRIGGERED",
                "message", "Attempting connection to MQTT broker"));
    }

    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> getConfig() {
        return ResponseEntity.ok(Map.of(
                "broker", broker,
                "topicFilter", topicFilter,
                "clientId", clientId));
    }

    @PostMapping("/publish-motor")
    public ResponseEntity<Void> publishMotor(
            @org.springframework.web.bind.annotation.RequestParam String deviceId,
            @org.springframework.web.bind.annotation.RequestParam boolean status) {
        ingestionService.publishMotorControl(deviceId, status);
        return ResponseEntity.ok().build();
    }
}
