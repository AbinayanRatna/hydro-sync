package com.hydrosync.device.feign;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;


@FeignClient(name = "USER", url = "http://localhost:8094")
public interface UserInterface {

    @PutMapping("/connect-device/{userId}/{deviceId}")
    public boolean connectDeviceToUser(@PathVariable String userId, @PathVariable String deviceId);

    @PutMapping("/disconnect-device/{userId}/{deviceId}")
    public boolean disconnectDeviceFromUser(@PathVariable String userId, @PathVariable String deviceId);
}
