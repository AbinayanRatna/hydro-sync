package com.hydrosync.ingestion.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class TelemetryData {

    @JsonProperty("id")
    private String id;

    @JsonProperty("deviceId")
    private String deviceId;

    @JsonProperty("temperature")
    private Double temperature;

    @JsonProperty("moisture")
    private Double moisture;

    @JsonProperty("waterLevel")
    private Double waterLevel;

    @JsonProperty("ph")
    private Double ph;

    @JsonProperty("humidity")
    public Double getHumidity() {
        return moisture;
    }

    @JsonProperty("humidity")
    public void setHumidity(Double humidity) {
        this.moisture = humidity;
    }

    @JsonProperty("phLevel")
    public Double getPhLevel() {
        return ph;
    }

    @JsonProperty("phLevel")
    public void setPhLevel(Double phLevel) {
        this.ph = phLevel;
    }

    @JsonProperty("timestamp")
    private String timestamp;

    @JsonProperty("motorStatus")
    private Boolean motorStatus;

    @JsonProperty("motorMessage")
    private String motorMessage;
}
