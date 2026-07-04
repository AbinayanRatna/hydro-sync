package com.hydrosync.telemetry.config;

import com.azure.cosmos.ConsistencyLevel;
import com.azure.cosmos.CosmosAsyncClient;
import com.azure.cosmos.CosmosAsyncContainer;
import com.azure.cosmos.CosmosAsyncDatabase;
import com.azure.cosmos.CosmosClientBuilder;
import com.azure.cosmos.models.CosmosContainerProperties;
import com.azure.cosmos.models.ThroughputProperties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class CosmosDbConfig {

    @Value("${azure.cosmos.endpoint}")
    private String endpoint;

    @Value("${azure.cosmos.key}")
    private String key;

    @Value("${azure.cosmos.database}")
    private String databaseName;

    @Value("${azure.cosmos.container}")
    private String containerName;

    @Bean
    public CosmosAsyncClient cosmosAsyncClient() {
        return new CosmosClientBuilder()
                .endpoint(endpoint)
                .key(key)
                .preferredRegions(List.of("West Europe"))
                .consistencyLevel(ConsistencyLevel.SESSION)
                .contentResponseOnWriteEnabled(true)
                .buildAsyncClient();
    }

    @Bean
    public CosmosAsyncContainer telemetryContainer(CosmosAsyncClient client) {
        client.createDatabaseIfNotExists(databaseName).block();
        CosmosAsyncDatabase database = client.getDatabase(databaseName);
        database.createContainerIfNotExists(
                new CosmosContainerProperties(containerName, "/deviceId"),
                ThroughputProperties.createManualThroughput(400)
        ).block();
        return database.getContainer(containerName);
    }
}
