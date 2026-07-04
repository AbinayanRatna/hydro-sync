package com.hydrosync.device.dto;

import lombok.Getter;
import lombok.Setter;

import jakarta.validation.constraints.NotBlank;

@Setter
@Getter
public class DeviceCreateCreds {

    @NotBlank(message = "device name cannot be blank")
    private String userName;

    @NotBlank(message = "password cannot be blank")
    private String password;
}
