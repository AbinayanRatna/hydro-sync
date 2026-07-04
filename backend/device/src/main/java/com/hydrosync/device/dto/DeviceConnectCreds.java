package com.hydrosync.device.dto;

import lombok.Getter;
import lombok.Setter;

import jakarta.validation.constraints.NotBlank;

@Setter
@Getter
public class DeviceConnectCreds {

    @NotBlank(message = "device name cannot be blank")
    private String deviceName;

    @NotBlank(message = "password cannot be blank")
    private String password;

    @NotBlank(message = "userId cannot be blank")
    private String userId;
}
