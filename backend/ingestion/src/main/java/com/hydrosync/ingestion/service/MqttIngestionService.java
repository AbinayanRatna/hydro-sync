package com.hydrosync.ingestion.service;

import com.azure.cosmos.CosmosAsyncContainer;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hydrosync.ingestion.model.TelemetryData;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.eclipse.paho.client.mqttv3.*;
import org.eclipse.paho.client.mqttv3.persist.MemoryPersistence;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Service
public class MqttIngestionService {

    private final CosmosAsyncContainer telemetryContainer;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private MqttAsyncClient mqttClient;
    private final AtomicBoolean connecting = new AtomicBoolean(false);
    private int messageCount = 0;

    @Value("${mqtt.broker}")
    private String broker;

    @Value("${mqtt.client-id}")
    private String clientId;

    @Value("${mqtt.username}")
    private String username;

    @Value("${mqtt.password}")
    private String password;

    @Value("${mqtt.topic-filter}")
    private String topicFilter;

    @Value("${mqtt.qos:1}")
    private int qos;

    @Value("${mqtt.reconnect-delay:5000}")
    private long reconnectDelay;

    public MqttIngestionService(CosmosAsyncContainer telemetryContainer) {
        this.telemetryContainer = telemetryContainer;
    }

    @PostConstruct
    public void init() {
        connect();
    }

    public synchronized void connect() {
        if (connecting.get()) {
            return;
        }
        connecting.set(true);
        try {
            if (mqttClient != null && mqttClient.isConnected()) {
                connecting.set(false);
                return;
            }

            String finalClientId = clientId + "-" + UUID.randomUUID().toString().substring(0, 8);
            mqttClient = new MqttAsyncClient(broker, finalClientId, new MemoryPersistence());

            MqttConnectOptions options = new MqttConnectOptions();
            if (username != null && !username.trim().isEmpty()) {
                options.setUserName(username);
            }
            if (password != null && !password.trim().isEmpty()) {
                options.setPassword(password.toCharArray());
            }
            if (broker.startsWith("ssl://")) {
                options.setSocketFactory(createTrustAllSslSocketFactory());
            }
            options.setAutomaticReconnect(true);
            options.setCleanSession(true);
            options.setKeepAliveInterval(60);

            mqttClient.setCallback(new MqttCallback() {
                @Override
                public void connectionLost(Throwable cause) {
                    log.warn("MQTT connection lost: {}", cause != null ? cause.getMessage() : "unknown");
                    scheduleReconnect();
                }

                @Override
                public void messageArrived(String topic, MqttMessage message) {
                    handleMessage(topic, message);
                }

                @Override
                public void deliveryComplete(IMqttDeliveryToken token) {
                }
            });

            log.info("Connecting to MQTT broker at {}...", broker);
            mqttClient.connect(options, null, new IMqttActionListener() {
                @Override
                public void onSuccess(IMqttToken asyncActionToken) {
                    log.info("Successfully connected to MQTT broker");
                    subscribe();
                    connecting.set(false);
                }

                @Override
                public void onFailure(IMqttToken asyncActionToken, Throwable exception) {
                    log.error("Failed to connect to MQTT broker: {}", exception.getMessage());
                    connecting.set(false);
                    scheduleReconnect();
                }
            });

        } catch (Exception e) {
            log.error("Error setting up MQTT client: {}", e.getMessage());
            connecting.set(false);
            scheduleReconnect();
        }
    }

    private void subscribe() {
        try {
            log.info("Subscribing to topic filter '{}'...", topicFilter);
            mqttClient.subscribe(topicFilter, qos, null, new IMqttActionListener() {
                @Override
                public void onSuccess(IMqttToken asyncActionToken) {
                    log.info("Successfully subscribed to '{}'", topicFilter);
                }

                @Override
                public void onFailure(IMqttToken asyncActionToken, Throwable exception) {
                    log.error("Failed to subscribe to '{}': {}", topicFilter, exception.getMessage());
                }
            });
        } catch (Exception e) {
            log.error("Exception subscribing to topic: {}", e.getMessage());
        }
    }

    private void scheduleReconnect() {
        new Thread(() -> {
            try {
                Thread.sleep(reconnectDelay);
                log.info("Attempting scheduled reconnect...");
                connect();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }).start();
    }

    private void handleMessage(String topic, MqttMessage message) {
        try {
            String payload = new String(message.getPayload(), StandardCharsets.UTF_8);
            log.info("Received MQTT message on topic '{}': {}", topic, payload);
            messageCount++;

            TelemetryData data = objectMapper.readValue(payload, TelemetryData.class);
            
            if (data.getId() == null) {
                data.setId(UUID.randomUUID().toString());
            }

            if (data.getDeviceId() == null) {
                String[] parts = topic.split("/");
                if (parts.length >= 2) {
                    data.setDeviceId(parts[1]);
                } else {
                    data.setDeviceId("unknown");
                }
            }

            if (data.getTimestamp() == null) {
                data.setTimestamp(Instant.now().toString());
            }

            telemetryContainer.createItem(data).subscribe(
                itemResponse -> {
                    log.info("Successfully persisted telemetry data to Cosmos DB for device: {}", data.getDeviceId());
                    forwardToTelemetryService(data);
                },
                error -> log.error("Failed to persist telemetry data to Cosmos DB: {}", error.getMessage())
            );

        } catch (Exception e) {
            log.error("Error parsing MQTT payload on topic '{}': {}", topic, e.getMessage());
        }
    }

    private final java.net.http.HttpClient httpClient = java.net.http.HttpClient.newHttpClient();

    private void forwardToTelemetryService(TelemetryData data) {
        try {
            String json = objectMapper.writeValueAsString(data);
            java.net.http.HttpRequest request = java.net.http.HttpRequest.newBuilder()
                    .uri(java.net.URI.create("http://localhost:8093/internal/publish"))
                    .header("Content-Type", "application/json")
                    .POST(java.net.http.HttpRequest.BodyPublishers.ofString(json))
                    .build();
            httpClient.sendAsync(request, java.net.http.HttpResponse.BodyHandlers.discarding());
        } catch (Exception e) {
            log.error("Failed to forward telemetry data: {}", e.getMessage());
        }
    }

    public void publishMotorControl(String deviceId, boolean status) {
        if (mqttClient == null || !mqttClient.isConnected()) {
            log.warn("Cannot publish motor control: MQTT client not connected");
            return;
        }
        try {
            String topic = "devices/" + deviceId + "/motor";
            String payload = "{\"motorStatus\":" + status + "}";
            MqttMessage message = new MqttMessage(payload.getBytes(StandardCharsets.UTF_8));
            message.setQos(qos);
            mqttClient.publish(topic, message);
            log.info("Published motor control status to topic {}: {}", topic, payload);
        } catch (Exception e) {
            log.error("Failed to publish motor control to MQTT broker", e);
        }
    }

    public boolean isConnected() {
        return mqttClient != null && mqttClient.isConnected();
    }

    public int getMessageCount() {
        return messageCount;
    }

    @PreDestroy
    public void cleanup() {
        try {
            if (mqttClient != null && mqttClient.isConnected()) {
                mqttClient.disconnect().waitForCompletion();
                log.info("Disconnected MQTT client");
            }
        } catch (Exception e) {
            log.error("Error during MQTT client cleanup: {}", e.getMessage());
        }
    }

    private javax.net.ssl.SSLSocketFactory createTrustAllSslSocketFactory() throws Exception {
        javax.net.ssl.TrustManager[] trustAllCerts = new javax.net.ssl.TrustManager[]{
            new javax.net.ssl.X509TrustManager() {
                public java.security.cert.X509Certificate[] getAcceptedIssuers() { return null; }
                public void checkClientTrusted(java.security.cert.X509Certificate[] certs, String authType) {}
                public void checkServerTrusted(java.security.cert.X509Certificate[] certs, String authType) {}
            }
        };
        javax.net.ssl.SSLContext sc = javax.net.ssl.SSLContext.getInstance("TLS");
        sc.init(null, trustAllCerts, new java.security.SecureRandom());
        return sc.getSocketFactory();
    }
}
