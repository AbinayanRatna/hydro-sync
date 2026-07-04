package com.hydrosync.device.model;

import lombok.Getter;
import lombok.Setter;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;

@Setter
@Getter
@Entity
@Table(name = "device_table")
public class Device {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "device name cannot be blank")
    private String deviceName;

    @NotBlank(message = "device password cannot be blank")
    @JsonIgnore
    private String devicePassword;

    private Long userId = null;

    public void setDeviceName(String deviceName) {
        this.deviceName = deviceName != null ? deviceName.toLowerCase() : null;
    }

    public String getEmail() {
        return deviceName != null ? deviceName.toLowerCase() : null;
    }

}
