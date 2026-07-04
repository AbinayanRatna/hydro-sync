package com.hydrosync.user.controller;

import com.hydrosync.user.service.UserService;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class UserFeignController {

    private final UserService userService;

    public UserFeignController(UserService userService) {
        this.userService = userService;
    }

    @PutMapping("/connect-device/{userId}/{deviceId}")
    public boolean connectDeviceToUser(@PathVariable String userId, @PathVariable String deviceId) {
        return userService.connectDevice(userId, deviceId);
    }

    @PutMapping("/disconnect-device/{userId}/{deviceId}")
    public boolean disconnectDeviceToUser(@PathVariable String userId, @PathVariable String deviceId) {
        return userService.disconnectDevice(userId, deviceId);
    }
}
