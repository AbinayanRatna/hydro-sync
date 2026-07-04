package com.hydrosync.telemetry.repository;

import com.azure.cosmos.CosmosAsyncContainer;
import com.azure.cosmos.models.CosmosQueryRequestOptions;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hydrosync.telemetry.model.TelemetryData;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class TelemetryRepository {

    private final CosmosAsyncContainer container;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public TelemetryRepository(CosmosAsyncContainer telemetryContainer) {
        this.container = telemetryContainer;
    }

    public Optional<TelemetryData> findLatestByDeviceId(String deviceId) {
        String query = String.format(
                "SELECT TOP 1 * FROM c WHERE c.deviceId = '%s' ORDER BY c.timestamp DESC", deviceId);
        List<TelemetryData> results = executeQuery(query);
        return results.isEmpty() ? Optional.empty() : Optional.of(results.get(0));
    }

    public List<TelemetryData> findByDeviceIdAndDate(String deviceId, String date) {
        String query = String.format(
                "SELECT * FROM c WHERE c.deviceId = '%s' AND c.timestamp >= '%sT00:00:00Z' AND c.timestamp <= '%sT23:59:59Z' ORDER BY c.timestamp ASC",
                deviceId, date, date);
        return executeQuery(query);
    }

    public List<TelemetryData> findByDeviceIdAndDateRange(String deviceId, String startDate, String endDate) {
        String query = String.format(
                "SELECT * FROM c WHERE c.deviceId = '%s' AND c.timestamp >= '%sT00:00:00Z' AND c.timestamp <= '%sT23:59:59Z' ORDER BY c.timestamp ASC",
                deviceId, startDate, endDate);
        return executeQuery(query);
    }

    public List<TelemetryData> findByDeviceId(String deviceId) {
        String query = String.format(
                "SELECT * FROM c WHERE c.deviceId = '%s' ORDER BY c.timestamp DESC", deviceId);
        return executeQuery(query);
    }

    private List<TelemetryData> executeQuery(String query) {
        return container.queryItems(query, new CosmosQueryRequestOptions(), JsonNode.class)
                .byPage()
                .flatMapIterable(page -> page.getElements())
                .map(node -> {
                    try {
                        return objectMapper.treeToValue(node, TelemetryData.class);
                    } catch (Exception e) {
                        throw new RuntimeException("Failed to deserialize telemetry document", e);
                    }
                })
                .collectList()
                .block();
    }
}
