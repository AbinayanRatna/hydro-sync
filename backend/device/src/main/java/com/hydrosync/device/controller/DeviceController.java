package com.hydrosync.device.controller;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.hydrosync.device.dto.DeviceConnectCreds;
import com.hydrosync.device.dto.DeviceCreateCreds;
import com.hydrosync.device.model.Device;
import com.hydrosync.device.service.DeviceService;

import jakarta.validation.Valid;

@RestController
public class DeviceController {

    private final DeviceService deviceService;

    public DeviceController(DeviceService deviceService) {
        this.deviceService = deviceService;
    }

    @PostMapping("/create")
    public ResponseEntity<?> createNewDevice(@Valid @RequestBody DeviceCreateCreds deviceCreds) {
        Optional<Device> existingDevice = deviceService.getDeviceByDeviceName(deviceCreds.getUserName());
        Map<String, String> response = new HashMap<>();
        if (existingDevice.isEmpty()) {
            deviceService.createDevice(deviceCreds);
            response.put("message", "device created successfully");
            return ResponseEntity.ok().body(response);
        } else {
            response.put("message", "already device registered");
            return ResponseEntity.badRequest().body(response);
        }
    }

    @GetMapping("/{deviceName}")
    public ResponseEntity<?> getDeviceByName(@PathVariable String deviceName) {
        Optional<Device> device = deviceService.getDeviceByDeviceName(deviceName);
        Map<String, String> response = new HashMap<>();
        if (device.isEmpty()) {
            response.put("message", "device not registered");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } else {
            return ResponseEntity.ok().body(device.get());
        }
    }

    @PutMapping(value = "/connect-device-user")
    public ResponseEntity<?> addUserIdToDevice(@Valid @RequestBody DeviceConnectCreds deviceConnectCreds) {
        Optional<Device> deviceExisting = deviceService.getDeviceByDeviceName(deviceConnectCreds.getDeviceName());
        Map<String, String> response = new HashMap<>();
        if (deviceExisting.isEmpty()) {
            response.put("message", "device not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }
        boolean isPasswordCorrect = deviceService.checkDevicePassword(deviceExisting.get(),
                deviceConnectCreds.getPassword());

        if (isPasswordCorrect == false) {
            response.put("message", "incorrect password");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
        boolean isDeviceConnectedToUser = deviceService.connectDeviceToUser(deviceExisting.get(),
                deviceConnectCreds.getUserId());
        if (!isDeviceConnectedToUser) {
            response.put("message", "user not found");
            return ResponseEntity.badRequest().body(response);
        }
        response.put("message", "user connected to device successfully");
        return ResponseEntity.ok().body(response);
    }

    @PutMapping("/disconnect-device-user/{userId}/{deviceName}")
    public ResponseEntity<?> removeUserIdFromDevice(@PathVariable String userId, @PathVariable String deviceName) {
        Optional<Device> deviceExisting = deviceService.getDeviceByDeviceName(deviceName);
        Map<String, String> response = new HashMap<>();
        if (deviceExisting.isEmpty()) {
            response.put("message", "device not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }
        boolean isDeviceDisconnectedFromUser = deviceService.disconnectDeviceFromUser(deviceExisting.get(), userId);
        if (!isDeviceDisconnectedFromUser) {
            response.put("message", "user not found or not connected");
            return ResponseEntity.badRequest().body(response);
        }
        response.put("message", "device disconnected from user successfully");
        return ResponseEntity.ok().body(response);
    }

    @DeleteMapping("/{deviceName}")
    public ResponseEntity<?> deleteDeviceByDeviceName(@PathVariable String deviceName) {
        Optional<Device> deviceExisting = deviceService.getDeviceByDeviceName(deviceName);
        Map<String, String> response = new HashMap<>();
        if (deviceExisting.isEmpty()) {
            response.put("message", "device not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } else {
            boolean results = deviceService.deleteDevice(deviceExisting.get());
            if (results) {
                response.put("message", "device deleted successfully");
            } else {
                response.put("message", "device is connected to a user, cannot delete");
            }
            return ResponseEntity.ok().body(response);
        }
    }

}
